import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    role: {
      type: String,
      enum: ['admin', 'farmer'],
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    farmerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Farmer',
      default: null,
    },
    farmerCode: {
      type: String,
      trim: true,
      uppercase: true,
      default: undefined,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    mustChangePin: {
      type: Boolean,
      default: false,
    },
    failedLoginAttempts: {
      type: Number,
      default: 0,
    },
    lockUntil: {
      type: Date,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

userSchema.index(
  { farmerCode: 1 },
  { unique: true, partialFilterExpression: { farmerCode: { $type: 'string' } } }
);

export const User = mongoose.model('User', userSchema);
