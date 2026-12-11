import mongoose from 'mongoose';

const slabSchema = new mongoose.Schema(
  {
    fat: { type: Number, required: true },
    snf: { type: Number, required: true },
    rate: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const rateChartSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    effectiveFrom: {
      type: String,
      required: true,
      index: true,
    },
    slabs: {
      type: [slabSchema],
      required: true,
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0,
        message: 'Rate chart must contain at least one Fat/SNF slab.',
      },
    },
    notes: {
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

export const RateChart = mongoose.model('RateChart', rateChartSchema);
