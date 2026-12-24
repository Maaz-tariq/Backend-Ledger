const accountModel = require('../model/account.model');

async function createAccountController(req, res, next) {
  try {
    const userId = req.user?._id || req.user?.userID || req.user?.id;

    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const account = await accountModel.create({
      user: userId,
    });

    return res.status(201).json({
      message: 'Account created successfully',
      account,
    });
  } catch (err) {
    return next(err);
  }
}

async function getUserAccountController(req, res) {
  const accounts = await accountModel.findOne({user:req.user._id})

  res.status(200).json({
    accounts
  })
}

async function getAccountBalance(req, res) {
  const { accountId } = req.params

  const account = await accountModel.findOne({
    _id: accountId,
    user: req.user._id
  })

  if(!account) {
    return res.status(401).json({
      message : "Account does not exists"
    })
  }

  const balance = await account.getBalance()

  res.status(200).json({
    accountId : account._id,
    balance : balance
  })
}

module.exports = { createAccountController, getUserAccountController , getAccountBalance};