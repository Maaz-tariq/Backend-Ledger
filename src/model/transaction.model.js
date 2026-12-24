const mongoose = require('mongoose')


const transactionSchema = new mongoose.Schema({
    
    fromAccount:{
        type: mongoose.Schema.Types.ObjectId,
        ref:'account',
        required:[true, 'Transaction must be debited from an account'],
        index: true
    },

    toAccount:{
        type: mongoose.Schema.Types.ObjectId,
        ref:'account',
        required:[true, 'Transaction must be cedited to an account'],
        index: true
    },

    status:{
        type: String,
        enum: {
            values : ["PENDING", "COMPLETED", "FAILED", "REVERSED"],
            message: "status can be completed, failed , pending or reserved"
        },
        default: "PENDING"
    },

    amount: {
        type: Number,
        required: [true, 'Amount is required for transaction'],
        min: [0, "Transaction cannot be negative"]
    },

    idempotencyKey: {
        type: String,
        required: [true, "Idempotency is required for each transaction"],
        unique:true,
        index: true
    }
}, {
    timestamps: true
})


const transactionModel = mongoose.model('transaction', transactionSchema)

module.exports = transactionModel