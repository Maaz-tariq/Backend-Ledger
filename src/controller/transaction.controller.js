const transactionModel = require('../model/transaction.model')
const accountModel = require('../model/account.model')
const ledgerModel = require('../model/ledger.model')
const emailService = require('../services/email.service')
const mongoose = require('mongoose')
const userModel = require('../model/user.model')

async function createTransaction(req, res) {
    const { toAccount , fromAccount, amount, idempotencyKey } = req.body

    if(!toAccount || !fromAccount || amount === undefined || !idempotencyKey) {
        return res.status(400).json({
            message: 'toAccount, fromAccount, amount, idempotencyKey are required'
        })
    }

    if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
        return res.status(400).json({
            message: 'Amount must be a positive finite number'
        })
    }

    if (fromAccount === toAccount) {
        return res.status(400).json({
            message: 'fromAccount and toAccount cannot be the same'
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

    if (!fromUserAccount.user.equals(req.user._id)) {
        return res.status(403).json({
            message: 'You are not authorized to transfer from this account'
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

    const session = await mongoose.startSession()
    let transaction
    try {
        await session.withTransaction(async () => {
            // Serialize concurrent debits from the same sender account
            await accountModel.updateOne(
                { _id: fromAccount },
                { $inc: { txnSeq: 1 } },
                { session }
            )

            const balance = await fromUserAccount.getBalance(session)
            if (balance < amount) {
                const err = new Error('Insufficient balance')
                err.statusCode = 400
                throw err
            }

            transaction = new transactionModel({
                fromAccount,
                toAccount,
                amount,
                idempotencyKey,
                status: 'PENDING'
            })

            await ledgerModel.create([{
                account: fromAccount,
                amount: amount,
                transaction: transaction._id,
                type: 'DEBITED'
            }], { session })

            await ledgerModel.create([{
                account: toAccount,
                amount: amount,
                transaction: transaction._id,
                type: 'CREDITED'
            }], { session })

            transaction.status = 'COMPLETED'
            await transaction.save({ session })
        })
    } catch (err) {
        if (err.statusCode) {
            return res.status(err.statusCode).json({ message: err.message })
        }
        return res.status(500).json({ message: err.message || 'Transaction failed' })
    } finally {
        await session.endSession()
    }

    // Email Notifications
    await emailService.sentTransactionEmail(req.user.email, amount, req.user.name, toAccount)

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

    if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
        return res.status(400).json({
            message: 'Amount must be a finite number greater than 0'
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
    let transaction
    try {
        await session.withTransaction(async () => {
            transaction = new transactionModel({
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
        })
    } catch (err) {
        return res.status(500).json({
            message: err.message || 'Initial funds transaction failed'
        })
    } finally {
        await session.endSession()
    }

    return res.status(200).json({
        message: 'Initial transaction funds completed successfully',
        transaction : transaction
    })
}

module.exports = { createTransaction, createInitialFundsController}