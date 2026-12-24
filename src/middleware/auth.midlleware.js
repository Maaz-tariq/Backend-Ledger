const userModel = require('../model/user.model')
const jwt = require('jsonwebtoken')
const tokenBlacklistModel = require('../model/blacklist.model')

async function authMiddleware(req, res, next) {
    const token = req.cookies?.token || req.headers.authorization?.split(" ")[1]

    if (!token) {
        return res.status(401).json({
            message: "Token is not provided. First Log in"
        })
    }

    const isBlackListed = await tokenBlacklistModel.findOne({token})

    if(isBlackListed) {
        return res.status(400).json({
            message : 'Unauthorized token'
        })
    }

    let decoded
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET)
    } catch (err) {
        return res.status(401).json({
            message: "Unauthorised access. Token is Invalid"
        })
    }

    try {
        const userId = decoded.userID || decoded.id || decoded.user
        const user = await userModel.findById(userId)

        if (!user) {
            return res.status(401).json({
                message: "Unauthorised access. User not found"
            })
        }

        req.user = user
        return next()
    } catch (err) {
        return next(err)
    }
}


async function authSystemUserMiddleware(req, res, next) {
    const token = req.cookies?.token || req.headers.authorization?.split(" ")[1]
    
    if (!token) {
        return res.status(401).json({
            message: "Token is not provided. First Log in"
        })
    }

    const isBlackListed = await tokenBlacklistModel.findOne({token})

    if(isBlackListed) {
        return res.status(400).json({
            message : 'Unauthorized token'
        })
    }

    let decoded
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET)
    } catch (err) {
        return res.status(401).json({
            message: "Unauthorised access. Token is Invalid"
        })
    }

    try {
        const userId = decoded.userID || decoded.userId || decoded.id || decoded.user
        const user = await userModel.findById(userId).select('+systemUser')

        if (!user) {
            return res.status(401).json({
                message: "Unauthorised access. User not found"
            })
        }

        if(!user.systemUser) {
            return res.status(403).json({
                message: "User is not a system user"
            })
        }

        req.user = user

        return next()
    } catch (err) {
        return next(err)
    }
}


module.exports = { authMiddleware , authSystemUserMiddleware}