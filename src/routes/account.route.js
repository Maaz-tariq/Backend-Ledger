const express = require('express')
const authMiddleware = require('../middleware/auth.midlleware')
const accountController = require('../controller/account.controller')

const routes = express.Router()

routes.post('/create-account', authMiddleware.authMiddleware, accountController.createAccountController)

routes.get('/', authMiddleware.authMiddleware, accountController.getUserAccountController)

routes.get('/balance/:accountId', authMiddleware.authMiddleware, accountController.getAccountBalance)

module.exports = routes