const express = require('express')
const authController = require('../controller/auth.controller')

const routes = express.Router()

routes.post('/register', authController.registerUserController)

routes.post('/login', authController.loginUserController)

routes.post('/logout', authController.userLogoutController)

module.exports = routes