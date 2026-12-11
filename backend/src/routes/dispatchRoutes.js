import express from 'express';
import { Dispatch } from '../models/Dispatch.js';
import { Collection } from '../models/Collection.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { getTodayDateStr, isValidDateStr } from '../utils/cycleUtils.js';
import { round2 } from '../utils/rateUtils.js';
import { recordAudit } from '../utils/audit.js';

const router = express.Router();

router.use(authenticate, requireRole('admin'));

async function getCollectedLitresForSession(date, sessionType) {
  const rows = await Collection.find({ date, session: sessionType, status: 'active' })
    .select('litres')
    .lean();
  return round2(rows.reduce((sum, r) => sum + Number(r.litres || 0), 0));
}

function computeDispatchStatus(collected, dispatched, received) {
  const diffDispatchVsCollected = round2(dispatched - collected);
  const diffReceivedVsDispatched = received !== null && received !== undefined ? round2(received - dispatched) : 0;
  const hasMismatch =
    Math.abs(diffDispatchVsCollected) > 0.01 ||
    (received !== null && received !== undefined && Math.abs(diffReceivedVsDispatched) > 0.01);

  return {
    differenceLitres: diffDispatchVsCollected,
    status: hasMismatch ? 'flagged' : 'matched',
  };
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { date, startDate, endDate, session, status } = req.query;
    const filter = {};
    if (date) filter.date = date;
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = startDate;
      if (endDate) filter.date.$lte = endDate;
    }
    if (session && session !== 'all') filter.session = session;
    if (status && status !== 'all') filter.status = status;

    const dispatches = await Dispatch.find(filter).sort({ date: -1, dispatchTime: -1 }).limit(200).lean();

    // Also include live collected snapshot for requested date if provided
    let liveCollected = null;
    if (date && isValidDateStr(date)) {
      const [morningCollected, eveningCollected] = await Promise.all([
        getCollectedLitresForSession(date, 'Morning'),
        getCollectedLitresForSession(date, 'Evening'),
      ]);
      liveCollected = {
        date,
        Morning: morningCollected,
        Evening: eveningCollected,
        total: round2(morningCollected + eveningCollected),
      };
    }

    res.json({ dispatches, liveCollected });
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const date = String(req.body.date || getTodayDateStr()).trim();
    const sessionType = req.body.session;
    const dispatchedLitres = round2(Number(req.body.dispatchedLitres));
    const hasReceived =
      req.body.receivedLitres !== undefined &&
      req.body.receivedLitres !== null &&
      req.body.receivedLitres !== '';
    const receivedLitres = hasReceived ? round2(Number(req.body.receivedLitres)) : null;
    const vehicleNumber = String(req.body.vehicleNumber || '').trim().toUpperCase();
    const tankerDetails = String(req.body.tankerDetails || '').trim();
    const receiptNumber = String(req.body.receiptNumber || '').trim();
    const mismatchNote = String(req.body.mismatchNote || '').trim();

    if (!isValidDateStr(date)) {
      throw new AppError('Date YYYY-MM-DD format mein honi chahiye.', 400);
    }
    if (!['Morning', 'Evening'].includes(sessionType)) {
      throw new AppError('Session Morning ya Evening chunein.', 400);
    }
    if (!Number.isFinite(dispatchedLitres) || dispatchedLitres < 0) {
      throw new AppError('Dispatched litres valid sankhya honi chahiye.', 400);
    }
    if (receivedLitres !== null && (!Number.isFinite(receivedLitres) || receivedLitres < 0)) {
      throw new AppError('Received litres valid sankhya honi chahiye.', 400);
    }

    const collectedLitresSnapshot = await getCollectedLitresForSession(date, sessionType);
    const { differenceLitres, status } = computeDispatchStatus(
      collectedLitresSnapshot,
      dispatchedLitres,
      receivedLitres
    );

    const dispatch = await Dispatch.create({
      date,
      session: sessionType,
      dispatchTime: new Date(),
      dispatchedLitres,
      receivedLitres,
      collectedLitresSnapshot,
      differenceLitres,
      status,
      mismatchNote,
      vehicleNumber,
      tankerDetails,
      receiptNumber,
      createdBy: req.user._id,
    });

    await recordAudit({
      actor: req.user,
      action: 'DISPATCH_RECORDED',
      entityType: 'Dispatch',
      entityId: dispatch._id,
      details: {
        date,
        session: sessionType,
        collectedLitresSnapshot,
        dispatchedLitres,
        receivedLitres,
        differenceLitres,
        status,
      },
    });

    res.status(201).json({
      message:
        status === 'flagged'
          ? 'Dispatch record ho gaya, lekin quantity mismatch hone ke karan jaanch ke liye flag kiya gaya hai.'
          : 'Sudha Dairy dispatch record safalta se save ho gaya.',
      dispatch,
    });
  })
);

router.patch(
  '/:id/verify',
  asyncHandler(async (req, res) => {
    const dispatch = await Dispatch.findById(req.params.id);
    if (!dispatch) {
      throw new AppError('Dispatch record nahi mila.', 404);
    }

    const hasReceived =
      req.body.receivedLitres !== undefined &&
      req.body.receivedLitres !== null &&
      req.body.receivedLitres !== '';
    if (hasReceived) {
      const val = round2(Number(req.body.receivedLitres));
      if (!Number.isFinite(val) || val < 0) {
        throw new AppError('Received litres valid hona chahiye.', 400);
      }
      dispatch.receivedLitres = val;
    }

    const mismatchNote = String(req.body.mismatchNote || dispatch.mismatchNote || '').trim();
    const markVerified = Boolean(req.body.markVerified);

    if (markVerified && !mismatchNote && dispatch.status === 'flagged') {
      throw new AppError('Mismatch verify karne ke liye verification note likhna zaroori hai.', 400);
    }

    dispatch.mismatchNote = mismatchNote;
    if (markVerified) {
      dispatch.status = 'verified';
      dispatch.verifiedBy = req.user._id;
      dispatch.verifiedAt = new Date();
    } else {
      const { differenceLitres, status } = computeDispatchStatus(
        dispatch.collectedLitresSnapshot,
        dispatch.dispatchedLitres,
        dispatch.receivedLitres
      );
      dispatch.differenceLitres = differenceLitres;
      dispatch.status = status;
    }

    await dispatch.save();

    await recordAudit({
      actor: req.user,
      action: markVerified ? 'DISPATCH_VERIFIED' : 'DISPATCH_UPDATED',
      entityType: 'Dispatch',
      entityId: dispatch._id,
      details: {
        receivedLitres: dispatch.receivedLitres,
        status: dispatch.status,
        mismatchNote,
      },
    });

    res.json({
      message: markVerified ? 'Dispatch mismatch verify ho gaya.' : 'Dispatch update ho gaya.',
      dispatch,
    });
  })
);

export default router;
