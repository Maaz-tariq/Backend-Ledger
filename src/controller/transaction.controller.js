const transactionModel = require('../model/transaction.model')
const accountModel = require('../model/account.model')
const ledgerModel = require('../model/ledger.model')
const emailService = require('../services/email.service')
const mongoose = require('mongoose')
const userModel = require('../model/user.model')

async function createTransaction(req, res) {
    const { toAccount , fromAccount, amount, idempotencyKey } = req.body

    if(!toAccount || !fromAccount || !amount ||  !idempotencyKey) {
        return res.status(401).json({
            message: 'toAccount ,fromAccount ,amount, idempotencyKey are required'
        })
    }

    const fromUserAccount = await accountModel.findOne({
        _id: fromAccount
    })

    const toUserAccount = await accountModel.findOne({
        _id: toAccount
    })

    if( !toUserAccount ||  !fromUserAccount) {
        return res.status(401).json({
            message : 'Invalid inAccount or fromAccount'
        })
    }

    // Creating an idempotency validator
    const doesTransactionExists = await transactionModel.findOne({
        idempotencyKey: idempotencyKey
    })

    if(doesTransactionExists) {
        if(doesTransactionExists.status == 'COMPLETED') {
            return res.status(200).json({
                message: 'Transaction has been completed'
            })
        }

        if(doesTransactionExists.status == 'PENDING') {
            return res.status(200).json({
                message: 'Transaction is being processed'
            })
        }

        if(doesTransactionExists.status == 'FAILED') {
            return res.status(500).json({
                message: 'previous Transaction has failed'
            })
        }

        if(doesTransactionExists.status == 'REVERSED') {
            return res.status(500).json({
                message: 'previous Transaction has reversed'
            })
        }
    }

    //Checck Account status
    if(fromUserAccount.status !== 'ACTIVE' || toUserAccount.status !== 'ACTIVE') {
        return res.status(500).json({
            message: 'Either sender or reciever account is not active'
        })
    }

    //Fetch sender balance
    const balance = await fromUserAccount.getBalance()

    if(balance < amount) {
        return res.status(401).json({
            message: 'Insufficiennt balance'
        })
    }

    const session = await mongoose.startSession()
    session.startTransaction()

    const transaction = new transactionModel({
        fromAccount,
        toAccount,
        amount,
        idempotencyKey,
        status : 'PENDING'
    })

    const debitLedgerEntry = await ledgerModel.create([{
        account: fromAccount,
        amount: amount,
        transaction: transaction._id,
        type: 'DEBITED'
    }], { session })

    (()=>{
        return new Promise((resolve) => setTimeout(resolve, 100 * 1000))
    })()

    const creditLedgerEntry = await ledgerModel.create([{
        account: toAccount,
        amount: amount,
        transaction: transaction._id,
        type: 'CREDITED'
    }], { session })

    transaction.status = 'COMPLETED'
    await transaction.save({ session })

    await session.commitTransaction()
    session.endSession()


    // Email Notifications
    await emailService.sentTransactionEmail(req.user.email, req.user.name, amount, toAccount)

    return res.status(200).json({
        message: 'Transaction processed successfully',
        transaction : transaction
    })
}


async  function createInitialFundsController(req, res) {
    const { toAccount, amount, idempotencyKey} = req.body

    if(!toAccount || !amount || !idempotencyKey) {
        return res.status(400).json({
            message: 'toAccount or amount or idempotency key'
        })
    }

    const toUserAccount = await accountModel.findOne({
        _id: toAccount
    })

    if(!toUserAccount) {
        return res.status(401).json({
            message: "Invalid toAccount"
        })
    }

    const fromUserAccount = await accountModel.findOne({
        user: req.user._id
    })

    if(!fromUserAccount) {
        return res.status(401).json({
            message: 'System user does not exist'
        })
    }

    const session = await mongoose.startSession()
    session.startTransaction()

    const transaction = new transactionModel({
        fromAccount: fromUserAccount._id,
        toAccount,
        amount,
        idempotencyKey,
        status: 'PENDING'
    })

    const debitLedgerEntry = await ledgerModel.create([{
        account: fromUserAccount._id,
        amount: amount,
        transaction: transaction._id,
        type: 'DEBITED'
    }], {session})

    const creditLedgerEntry = await ledgerModel.create([{
        account: toAccount,
        amount: amount,
        transaction: transaction._id,
        type: 'CREDITED'
    }], {session})

    transaction.status = 'COMPLETED'
    await transaction.save({session})

    await session.commitTransaction()
    session.endSession()

    return res.status(200).json({
        message: 'Initial transaction funds completed successfully',
        transaction : transaction
    })
}

module.exports = { createTransaction, createInitialFundsController}