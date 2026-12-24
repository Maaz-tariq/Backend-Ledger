const mongoose = require('mongoose');
const ledgerModel = require('../model/ledger.model')

const accountSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'user',
      required: [true, 'Account must be affiliated with a user'],
    },
    status: {
      type: String,
      enum: {
        values: ['ACTIVE', 'FROZEN', 'CLOSED'],
        message: 'Status can be ACTIVE, FROZEN, or CLOSED',
      },
      default: 'ACTIVE',
    },
    currency: {
      type: String,
      required: [true, 'Currency is required'],
      default: 'INR',
    },
    txnSeq: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

accountSchema.index({ user: 1, status: 1 });

accountSchema.methods.getBalance = async function (session) {
  const aggregate = ledgerModel.aggregate([
    { $match: { account: this._id } },
    {
      $group: {
        _id: null,
        totalDebit: {
          $sum: {
            $cond: [{ $eq: ['$type', 'DEBITED'] }, '$amount', 0],
          },
        },
        totalCredit: {
          $sum: {
            $cond: [{ $eq: ['$type', 'CREDITED'] }, '$amount', 0],
          },
        },
      },
    },
    {
      $project: {
        _id: 0,
        balance: { $subtract: ['$totalCredit', '$totalDebit'] },
      },
    },
  ]);

  if (session) {
    aggregate.session(session);
  }

  const balanceData = await aggregate;

  if (balanceData.length === 0) {
    return 0;
  }

  return balanceData[0].balance;
};

const accountModel = mongoose.model('account', accountSchema);

module.exports = accountModel;