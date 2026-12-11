import mongoose from 'mongoose';

const ledgerSchema = new mongoose.Schema(
  {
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
    date: {
      type: String,
      required: true,
      index: true,
    },
    entryTime: {
      type: Date,
      default: Date.now,
    },
    type: {
      type: String,
      enum: ['opening_balance', 'milk_credit', 'payment', 'adjustment', 'cancellation_reversal'],
      required: true,
      index: true,
    },
    /**
     * Signed amount:
     * +ve increases balance dairy owes farmer (milk payable / credit adjustment / opening due)
     * -ve decreases balance (payout / advance / cancellation reversal / debit adjustment)
     */
    amount: {
      type: Number,
      required: true,
    },
    paymentMode: {
      type: String,
      enum: ['Cash', 'UPI', 'Bank', null],
      default: null,
    },
    remarks: {
      type: String,
      default: '',
      trim: true,
    },
    cycleKey: {
      type: String,
      required: true,
      index: true,
    },
    referenceModel: {
      type: String,
      enum: ['Collection', 'Farmer', null],
      default: null,
    },
    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    idempotencyKey: {
      type: String,
      default: undefined,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

ledgerSchema.index({ farmer: 1, date: 1, entryTime: 1 });
ledgerSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });

export const Ledger = mongoose.model('Ledger', ledgerSchema);
