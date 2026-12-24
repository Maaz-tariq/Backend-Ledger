const mongoose = require('mongoose')

async function connectDB() {
    try {
        await mongoose.connect(process.env.MONGO_URI)
        console.log("DATABASE HAS BENN CONNECTED")
    } catch (error) {
        console.error("DATABASE CONNECTION FAIL", error)
        process.exit(1)
    }
}

module.exports = connectDB