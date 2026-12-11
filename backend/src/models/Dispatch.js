import mongoose from 'mongoose';

const dispatchSchema = new mongoose.Schema(
  {
    date: {
      type: String,
      required: true,
      index: true,
    },
    session: {
      type: String,
      enum: ['Morning', 'Evening'],
      required: true,
    },
    dispatchTime: {
      type: Date,
      default: Date.now,
    },
    dispatchedLitres: {
      type: Number,
      required: true,
      min: 0,
    },
    receivedLitres: {
      type: Number,
      default: null,
      min: 0,
    },
    collectedLitresSnapshot: {
      type: Number,
      required: true,
      default: 0,
    },
    differenceLitres: {
      type: Number,
      required: true,
      default: 0,
    },
    status: {
      type: String,
      enum: ['matched', 'flagged', 'verified'],
      default: 'matched',
    },
    mismatchNote: {
      type: String,
      default: '',
      trim: true,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    vehicleNumber: {
      type: String,
      default: '',
      trim: true,
      uppercase: true,
    },
    tankerDetails: {
      type: String,
      default: '',
      trim: true,
    },
    receiptNumber: {
      type: String,
      default: '',
      trim: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

dispatchSchema.index({ date: 1, session: 1 });

export const Dispatch = mongoose.model('Dispatch', dispatchSchema);
