import express from 'express';
import { Farmer } from '../models/Farmer.js';
import { RateChart } from '../models/RateChart.js';
import { Collection } from '../models/Collection.js';
import { Ledger } from '../models/Ledger.js';
import { Dispatch } from '../models/Dispatch.js';
import { AuditLog } from '../models/AuditLog.js';
import { User } from '../models/User.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { isReplicaSetSupported } from '../config/db.js';
import { recordAudit } from '../utils/audit.js';

const router = express.Router();

router.use(authenticate, requireRole('admin'));

router.get(
  '/system-status',
  asyncHandler(async (req, res) => {
    const [farmers, collections, ledgers, dispatches, rateCharts, auditLogs] = await Promise.all([
      Farmer.countDocuments(),
      Collection.countDocuments(),
      Ledger.countDocuments(),
      Dispatch.countDocuments(),
      RateChart.countDocuments(),
      AuditLog.countDocuments(),
    ]);

    res.json({
      replicaSetEnabled: isReplicaSetSupported(),
      counts: { farmers, collections, ledgers, dispatches, rateCharts, auditLogs },
    });
  })
);

router.get(
  '/audit-logs',
  asyncHandler(async (req, res) => {
    const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(100).lean();
    res.json({ logs });
  })
);

router.get(
  '/export',
  asyncHandler(async (req, res) => {
    const [farmers, rateCharts, collections, ledgers, dispatches, auditLogs, farmerUsers] =
      await Promise.all([
        Farmer.find().lean(),
        RateChart.find().lean(),
        Collection.find().lean(),
        Ledger.find().lean(),
        Dispatch.find().lean(),
        AuditLog.find().lean(),
        User.find({ role: 'farmer' }).lean(),
      ]);

    await recordAudit({
      actor: req.user,
      action: 'DATABASE_BACKUP_EXPORTED',
      entityType: 'System',
      details: {
        farmers: farmers.length,
        collections: collections.length,
        ledgers: ledgers.length,
        dispatches: dispatches.length,
      },
    });

    res.json({
      app: 'Smart Dairy',
      version: 1,
      exportedAt: new Date().toISOString(),
      data: {
        farmers,
        rateCharts,
        collections,
        ledgers,
        dispatches,
        auditLogs,
        farmerUsers,
      },
    });
  })
);

router.post(
  '/restore',
  asyncHandler(async (req, res) => {
    const payload = req.body;
    if (!payload || payload.app !== 'Smart Dairy' || !payload.data) {
      throw new AppError('Invalid Smart Dairy backup file format.', 400);
    }

    const { farmers, rateCharts, collections, ledgers, dispatches, auditLogs, farmerUsers } =
      payload.data;

    if (!Array.isArray(farmers) || !Array.isArray(rateCharts) || !Array.isArray(collections) || !Array.isArray(ledgers)) {
      throw new AppError('Backup file adhoori ya kharab hai.', 400);
    }

    await Promise.all([
      Farmer.deleteMany({}),
      RateChart.deleteMany({}),
      Collection.deleteMany({}),
      Ledger.deleteMany({}),
      Dispatch.deleteMany({}),
      AuditLog.deleteMany({}),
      User.deleteMany({ role: 'farmer' }),
    ]);

    if (farmers.length) await Farmer.insertMany(farmers);
    if (rateCharts.length) await RateChart.insertMany(rateCharts);
    if (collections.length) await Collection.insertMany(collections);
    if (ledgers.length) await Ledger.insertMany(ledgers);
    if (Array.isArray(dispatches) && dispatches.length) await Dispatch.insertMany(dispatches);
    if (Array.isArray(auditLogs) && auditLogs.length) await AuditLog.insertMany(auditLogs);
    if (Array.isArray(farmerUsers) && farmerUsers.length) await User.insertMany(farmerUsers);

    await recordAudit({
      actor: req.user,
      action: 'DATABASE_BACKUP_RESTORED',
      entityType: 'System',
      details: {
        exportedAt: payload.exportedAt,
        farmers: farmers.length,
        collections: collections.length,
      },
    });

    res.json({
      message: 'Database backup safalta se restore ho gaya.',
      counts: {
        farmers: farmers.length,
        rateCharts: rateCharts.length,
        collections: collections.length,
        ledgers: ledgers.length,
        dispatches: Array.isArray(dispatches) ? dispatches.length : 0,
      },
    });
  })
);

export default router;
