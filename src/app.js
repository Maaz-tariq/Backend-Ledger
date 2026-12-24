const express = require('express')
const cookieparser = require('cookie-parser')

const authRoutes = require('./routes/auth.routes')
const accountRoutes =require('./routes/account.route')
const transactionRoutes = require('./routes/transaction.route')

const app = express()
app.use(express.json())
app.use(cookieparser())

app.get("/", (req, res) => {
    res.send("Ledger service is up and running")
})

app.use('/api/auth', authRoutes)
app.use('/api/account', accountRoutes)
app.use('/api/transaction', transactionRoutes)

module.exports = app