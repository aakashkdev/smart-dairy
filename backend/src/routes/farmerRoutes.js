import express from 'express';
import bcrypt from 'bcryptjs';
import { Farmer } from '../models/Farmer.js';
import { User } from '../models/User.js';
import { Ledger } from '../models/Ledger.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { withTransaction, sessionOpts } from '../config/db.js';
import { getTodayDateStr, isValidDateStr, getCycleInfo } from '../utils/cycleUtils.js';
import { getAllFarmersBalancesMap, computeFarmerBalance } from '../utils/ledgerUtils.js';
import { round2 } from '../utils/rateUtils.js';
import { recordAudit } from '../utils/audit.js';

const router = express.Router();

router.use(authenticate, requireRole('admin'));

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const search = String(req.query.search || '').trim();
    const activeParam = req.query.active;

    const filter = {};
    if (activeParam === 'true') filter.isActive = true;
    if (activeParam === 'false') filter.isActive = false;

    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ farmerCode: regex }, { name: regex }, { village: regex }, { mobile: regex }];
    }

    const [farmers, balancesMap, farmerUsers] = await Promise.all([
      Farmer.find(filter).sort({ farmerCode: 1 }).lean(),
      getAllFarmersBalancesMap(),
      User.find({ role: 'farmer' })
        .select('farmerId farmerCode mustChangePin lockUntil isActive')
        .lean(),
    ]);

    const userMap = new Map(farmerUsers.map((u) => [String(u.farmerId), u]));
    const now = new Date();

    const data = farmers.map((f) => {
      const login = userMap.get(String(f._id));
      return {
        ...f,
        currentBalance: balancesMap.get(String(f._id)) ?? 0,
        hasLogin: Boolean(login),
        mustChangePin: Boolean(login?.mustChangePin),
        isLocked: Boolean(login?.lockUntil && new Date(login.lockUntil) > now),
      };
    });

    res.json({ farmers: data });
  })
);

router.get(
  '/code/:code',
  asyncHandler(async (req, res) => {
    const code = String(req.params.code || '').trim().toUpperCase();
    const farmer = await Farmer.findOne({ farmerCode: code }).lean();
    if (!farmer) {
      throw new AppError('Farmer code nahi mila.', 404);
    }
    const [currentBalance, login] = await Promise.all([
      computeFarmerBalance(farmer._id),
      User.findOne({ farmerId: farmer._id, role: 'farmer' })
        .select('mustChangePin lockUntil isActive')
        .lean(),
    ]);
    res.json({
      farmer: {
        ...farmer,
        currentBalance,
        hasLogin: Boolean(login),
        mustChangePin: Boolean(login?.mustChangePin),
        isLocked: Boolean(login?.lockUntil && new Date(login.lockUntil) > new Date()),
      },
    });
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const farmerCode = String(req.body.farmerCode || '').trim().toUpperCase();
    const name = String(req.body.name || '').trim();
    const mobile = String(req.body.mobile || '').trim();
    const village = String(req.body.village || '').trim();
    const joinedOn = req.body.joinedOn || getTodayDateStr();
    const openingBalance = round2(Number(req.body.openingBalance || 0));
    const openingBalanceDate = req.body.openingBalanceDate || joinedOn;
    const openingBalanceRemark = String(req.body.openingBalanceRemark || '').trim();
    const temporaryPin = String(req.body.temporaryPin || '').trim();

    if (!farmerCode || !name || !mobile || !village) {
      throw new AppError('Farmer Code, Name, Mobile aur Village sabhi bharna zaroori hai.', 400);
    }
    if (!/^[A-Z0-9_-]{2,20}$/.test(farmerCode)) {
      throw new AppError('Farmer Code mein sirf letters aur numbers (e.g. F012) hone chahiye.', 400);
    }
    if (!/^\d{10}$/.test(mobile)) {
      throw new AppError('Mobile number 10 ankon ka hona chahiye.', 400);
    }
    if (!isValidDateStr(joinedOn) || !isValidDateStr(openingBalanceDate)) {
      throw new AppError('Date format YYYY-MM-DD hona chahiye.', 400);
    }
    if (temporaryPin && !/^\d{4,6}$/.test(temporaryPin)) {
      throw new AppError('Temporary PIN 4 se 6 ankon ka hona chahiye.', 400);
    }

    const existing = await Farmer.findOne({ farmerCode });
    if (existing) {
      throw new AppError(`Farmer Code ${farmerCode} pehle se maujood hai.`, 409);
    }

    const createdFarmer = await withTransaction(async (session) => {
      const [farmer] = await Farmer.create(
        [
          {
            farmerCode,
            name,
            mobile,
            village,
            isActive: true,
            openingBalance,
            openingBalanceDate: openingBalance !== 0 ? openingBalanceDate : '',
            openingBalanceRemark,
            joinedOn,
          },
        ],
        sessionOpts(session)
      );

      if (openingBalance !== 0) {
        const cycle = getCycleInfo(openingBalanceDate);
        await Ledger.create(
          [
            {
              farmer: farmer._id,
              farmerCode: farmer.farmerCode,
              date: openingBalanceDate,
              type: 'opening_balance',
              amount: openingBalance,
              remarks:
                openingBalanceRemark ||
                (openingBalance > 0
                  ? 'Opening Balance (Previous Due)'
                  : 'Opening Balance (Previous Advance)'),
              cycleKey: cycle.cycleKey,
              referenceModel: 'Farmer',
              referenceId: farmer._id,
              createdBy: req.user._id,
            },
          ],
          sessionOpts(session)
        );
      }

      if (temporaryPin) {
        const passwordHash = await bcrypt.hash(temporaryPin, 10);
        await User.create(
          [
            {
              username: farmer.farmerCode,
              role: 'farmer',
              name: farmer.name,
              farmerId: farmer._id,
              farmerCode: farmer.farmerCode,
              passwordHash,
              mustChangePin: true,
              isActive: true,
            },
          ],
          sessionOpts(session)
        );
      }

      await recordAudit({
        actor: req.user,
        action: 'FARMER_CREATED',
        entityType: 'Farmer',
        entityId: farmer._id,
        details: { farmerCode, name, openingBalance, hasLogin: Boolean(temporaryPin) },
        session,
      });

      return farmer;
    });

    res.status(201).json({
      message: `Farmer ${createdFarmer.farmerCode} safalta se add ho gaya.`,
      farmer: {
        ...createdFarmer.toObject(),
        currentBalance: openingBalance,
        hasLogin: Boolean(temporaryPin),
        mustChangePin: Boolean(temporaryPin),
      },
    });
  })
);

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const farmer = await Farmer.findById(req.params.id);
    if (!farmer) {
      throw new AppError('Farmer nahi mila.', 404);
    }

    const name = req.body.name !== undefined ? String(req.body.name).trim() : farmer.name;
    const mobile = req.body.mobile !== undefined ? String(req.body.mobile).trim() : farmer.mobile;
    const village = req.body.village !== undefined ? String(req.body.village).trim() : farmer.village;
    const isActive = req.body.isActive !== undefined ? Boolean(req.body.isActive) : farmer.isActive;

    if (!name || !mobile || !village) {
      throw new AppError('Name, Mobile aur Village khali nahi ho sakte.', 400);
    }
    if (!/^\d{10}$/.test(mobile)) {
      throw new AppError('Mobile number 10 ankon ka hona chahiye.', 400);
    }

    const before = { name: farmer.name, mobile: farmer.mobile, village: farmer.village, isActive: farmer.isActive };

    farmer.name = name;
    farmer.mobile = mobile;
    farmer.village = village;
    farmer.isActive = isActive;
    await farmer.save();

    await User.updateOne(
      { farmerId: farmer._id, role: 'farmer' },
      { $set: { name: farmer.name, isActive: farmer.isActive } }
    );

    await recordAudit({
      actor: req.user,
      action: 'FARMER_UPDATED',
      entityType: 'Farmer',
      entityId: farmer._id,
      details: { farmerCode: farmer.farmerCode, before, after: { name, mobile, village, isActive } },
    });

    const currentBalance = await computeFarmerBalance(farmer._id);
    res.json({
      message: 'Farmer details update ho gayi.',
      farmer: { ...farmer.toObject(), currentBalance },
    });
  })
);

router.post(
  '/:id/pin',
  asyncHandler(async (req, res) => {
    const temporaryPin = String(req.body.temporaryPin || '').trim();
    if (!/^\d{4,6}$/.test(temporaryPin)) {
      throw new AppError('Temporary PIN 4 se 6 ankon (digits) ka hona chahiye.', 400);
    }

    const farmer = await Farmer.findById(req.params.id);
    if (!farmer) {
      throw new AppError('Farmer nahi mila.', 404);
    }

    const passwordHash = await bcrypt.hash(temporaryPin, 10);
    const existingUser = await User.findOne({ farmerId: farmer._id, role: 'farmer' });

    if (existingUser) {
      existingUser.passwordHash = passwordHash;
      existingUser.mustChangePin = true;
      existingUser.failedLoginAttempts = 0;
      existingUser.lockUntil = null;
      existingUser.isActive = farmer.isActive;
      existingUser.name = farmer.name;
      await existingUser.save();
    } else {
      await User.create({
        username: farmer.farmerCode,
        role: 'farmer',
        name: farmer.name,
        farmerId: farmer._id,
        farmerCode: farmer.farmerCode,
        passwordHash,
        mustChangePin: true,
        isActive: farmer.isActive,
      });
    }

    await recordAudit({
      actor: req.user,
      action: existingUser ? 'FARMER_PIN_RESET' : 'FARMER_LOGIN_CREATED',
      entityType: 'Farmer',
      entityId: farmer._id,
      details: { farmerCode: farmer.farmerCode },
    });

    res.json({
      message: `${farmer.farmerCode} ke liye temporary PIN set ho gaya. Pehle login par farmer ko PIN badalna hoga.`,
    });
  })
);

export default router;
