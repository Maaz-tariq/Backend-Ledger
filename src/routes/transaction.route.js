const express = require('express')
const authMiddleware = require('../middleware/auth.midlleware')
const transactionController = require('../controller/transaction.controller')

const routes = express.Router()

routes.post('/', authMiddleware.authMiddleware, transactionController.createTransaction)
routes.post('/system/initial-funds', authMiddleware.authSystemUserMiddleware, transactionController.createInitialFundsController)

module.exports = routes