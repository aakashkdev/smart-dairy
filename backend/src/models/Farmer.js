import mongoose from 'mongoose';

const farmerSchema = new mongoose.Schema(
  {
    farmerCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    mobile: {
      type: String,
      default: '',
      trim: true,
    },
    mobileVerifiedByAdmin: {
      type: Boolean,
      default: false,
    },
    mobileUpdatedAt: {
      type: Date,
      default: null,
    },
    village: {
      type: String,
      required: true,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    openingBalance: {
      type: Number,
      default: 0,
    },
    openingBalanceDate: {
      type: String,
      default: '',
    },
    openingBalanceRemark: {
      type: String,
      default: '',
      trim: true,
    },
    joinedOn: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

farmerSchema.index({ name: 'text', farmerCode: 'text', village: 'text' });

export const Farmer = mongoose.model('Farmer', farmerSchema);
