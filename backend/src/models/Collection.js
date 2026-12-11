import mongoose from 'mongoose';

const collectionSchema = new mongoose.Schema(
  {
    date: {
      type: String,
      required: true,
      index: true,
    },
    entryTime: {
      type: Date,
      default: Date.now,
    },
    session: {
      type: String,
      enum: ['Morning', 'Evening'],
      required: true,
    },
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Farmer',
      required: true,
      index: true,
    },
    farmerCode: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    litres: {
      type: Number,
      required: true,
      min: 0.1,
    },
    fat: {
      type: Number,
      required: true,
      min: 0.1,
    },
    snf: {
      type: Number,
      required: true,
      min: 0.1,
    },
    rate: {
      type: Number,
      required: true,
      min: 0,
    },
    ratePaise: {
      type: Number,
      default: 0,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    amountPaise: {
      type: Number,
      default: 0,
    },
    machineAmount: {
      type: Number,
      default: null,
    },
    rateChartId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RateChart',
      required: true,
    },
    rateChartVersion: {
      type: String,
      default: '',
    },
    cycleKey: {
      type: String,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['active', 'cancelled'],
      default: 'active',
      index: true,
    },
    cancelReason: {
      type: String,
      default: '',
      trim: true,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    idempotencyKey: {
      type: String,
      default: undefined,
    },
    slipNumber: {
      type: String,
      required: true,
      unique: true,
    },
    anomalyAlert: {
      hasAlert: { type: Boolean, default: false },
      type: { type: String, default: '' },
      message: { type: String, default: '' },
      avgFat: { type: Number, default: null },
      avgSnf: { type: Number, default: null },
      fatDiffPct: { type: Number, default: null },
      snfDiffPct: { type: Number, default: null },
      sampleCount: { type: Number, default: 0 },
      acknowledged: { type: Boolean, default: false },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

collectionSchema.index({ farmer: 1, date: 1, session: 1 });
collectionSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });

export const Collection = mongoose.model('Collection', collectionSchema);
