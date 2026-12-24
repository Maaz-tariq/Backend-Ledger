const userModel = require('../model/user.model')
const jwt = require('jsonwebtoken')
const emailService = require('../services/email.service')
const tokenBlacklistModel = require('../model/blacklist.model')

async function registerUserController (req, res) {
    const {name,  email, password} = req.body

    const emailExists = await userModel.findOne({
        email:email
    })

    if(emailExists) {
        return res.status(422).json({
            message: "Email already exists"
        })
    }

    const user = await userModel.create({
        name,
        email,
        password
    })

    const token = jwt.sign({userID: user._id}, process.env.JWT_SECRET, {expiresIn:"3d"})

    res.cookie('token', token, {
      httpOnly: true,
      sameSite: 'lax',
    })

    res.status(200).json({
        message: "user created successfully",
        user:{
            _id:user._id,
            email:user.email,
            name:user.name
        }
    })

    await emailService.sendRegistrationEmail(user.email, user.name)
}

async function loginUserController(req, res) {
    const { email, password} = req.body

    const user = await userModel.findOne({
        email
    }).select('+password')

    if(!user) {
        return res.status(401).json({
            message: "Email or Password is invalid"
        })
    }

    const isValidPassword = await user.comparePassword(password)

    if(!isValidPassword) {
        return res.status(401).json({
            message:"Password is invalid"
        })
    }

    const token = jwt.sign({userID: user._id}, process.env.JWT_SECRET, {expiresIn:"3d"})

    res.cookie('token', token, {
      httpOnly: true,
      sameSite: 'lax',
    })

    res.status(200).json({
        message: "user logged in successfully",
        user:{
            _id:user._id,
            email:user.email,
            name:user.name
        }
    })

}

async function userLogoutController(req, res) {
    const token = req.cookies.token

    if(!token){
        return res.status(400).json({
            message: 'User logged out already'
        })
    }

    res.cookie('token', "")

    await tokenBlacklistModel.create({
        token: token
    })

    res.status(200).json({
            message: 'User logged out successfully'
        })
}

module.exports = {registerUserController, loginUserController, userLogoutController}