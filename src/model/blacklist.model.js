const mongoose = require('mongoose')

const tokenBlackListingSchema = new mongoose.Schema({
    token: {
        type: String,
        required: [true, "Token is required for blacklisting"],
        unique:[true, "Token is already blacklisted"]
    }, 
    },
    {
    timestamps: true
})

tokenBlackListingSchema.index({blacklistedAt : 1} , {
    expireAfterSeconds:  60 * 60 * 24 * 3
})

const tokenBlacklistModel = mongoose.model('tokenBlacklist', tokenBlackListingSchema)

module.exports = tokenBlacklistModel