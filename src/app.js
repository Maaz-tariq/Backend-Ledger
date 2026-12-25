const express = require('express')
const cookieparser = require('cookie-parser')
const mongoose = require('mongoose')

const authRoutes = require('./routes/auth.routes')
const accountRoutes =require('./routes/account.route')
const transactionRoutes = require('./routes/transaction.route')

const app = express()
app.use(express.json())
app.use(cookieparser())

const MAX_LAG_MS = Number(process.env.MAX_LAG_MS) || 500
let eventLoopLagMs = 0
let lastTick = Date.now()
setInterval(() => {
    const now = Date.now()
    eventLoopLagMs = Math.max(0, now - lastTick - 1000)
    lastTick = now
}, 1000).unref()

app.get('/health', (req, res) => {
    const dbReady = mongoose.connection.readyState === 1
    return res.status(dbReady ? 200 : 503).json({
        status: dbReady ? 'ok' : 'unavailable'
    })
})

app.use((req, res, next) => {
    if (mongoose.connection.readyState !== 1) {
        return res.status(503).json({ message: 'Service temporarily unavailable' })
    }
    if (eventLoopLagMs > MAX_LAG_MS) {
        res.set('Retry-After', '10')
        return res.status(503).json({ message: 'Server is busy, please try again' })
    }
    return next()
})

app.get("/", (req, res) => {
    res.send("Ledger service is up and running")
})

app.use('/api/auth', authRoutes)
app.use('/api/account', accountRoutes)
app.use('/api/transaction', transactionRoutes)

module.exports = app