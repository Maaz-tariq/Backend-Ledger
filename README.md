# 🏦 Ledger Banking API

A banking transaction system backend built with **Node.js**, **Express**, and **MongoDB** — built with a focus on **data consistency**, **auditability**, and **secure financial operations**.

🎯 Built using a **Ledger-based architecture** — balances are never stored, they are always derived from ledger entries.

 **🌐 Live API:** `https://backend-ledger-widn.onrender.com/`

<p align="center">
  <img src="./images/Server%20image.png" width="600" alt="Project Overview"/>
</p>


 ---

## 📌 Table of Contents

- [Architecture Overview](#architecture-overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [API Reference](#api-reference)
  - [Auth Routes](#auth-routes)
  - [Account Routes](#account-routes)
  - [Transaction Routes](#transaction-routes)
- [How the Ledger System Works](#how-the-ledger-system-works)
- [Idempotency Keys](#idempotency-keys)
- [License](#license)

---

<a id="architecture-overview"></a>
## 🏗 Architecture Overview

```
Client Request
      │
      ▼
  Express Router
      │
      ▼
Auth Middleware (JWT Verify)
      │
      ▼
  Controller
      │
      ▼
  MongoDB (Atlas)
  ┌──────────────────────────────────────┐
  │  Users │ Accounts │ Transactions     │
  │                   │ Ledger Entries   │
  └──────────────────────────────────────┘
      │
      ▼
  Nodemailer (Gmail OAuth)
  [Email Alerts on Account Events]
```


The project follows a **modular MVC-style architecture** with clear separation between routes, middleware, controllers and models, plus an email service.

---
<a id="system-architecture-diagram"></a>
## 🗺 System Architecture Diagram

![System Architecture Diagram](images/ledger-architecture.svg)

---

<a id="features"></a>
## ✨ Features

- 🔐 **JWT Authentication** with bcrypt password hashing
- 📧 **Email Notifications** via Nodemailer + Google Gmail OAuth
- 🏦 **Account Creation** for authenticated users
- 📒 **Ledger-Based Balance Calculation** — no stored balances
- 🔁 **Idempotency Keys** — prevents duplicate transactions on retry
- 🔒 **Atomic Transfers** — MongoDB transactions guard against concurrent overspending
- 📊 **MongoDB Aggregation Pipeline** — dynamic balance computation
- 🛡️ **Auth Middleware** on all protected routes
- 🔑 **System-level access control** for fund injection
- ☁️ **Deployed on Render** with secured environment variables

---


<a id="tech-stack"></a>
## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js |
| Framework | Express.js |
| Database | MongoDB Atlas + Mongoose |
| Authentication | JWT + bcrypt |
| Email Service | Nodemailer + Google Gmail API (OAuth2) |
| Deployment | Render |

---

<a id="project-structure"></a>
## 📁 Project Structure

```
Backend-Ledger/
├── src/
│   ├── config/        db.js
│   ├── controller/    auth, account, transaction
│   ├── middleware/    auth.midlleware.js
│   ├── model/         user, account, transaction, ledger, blacklist
│   ├── routes/        auth, account, transaction
│   ├── services/      email.service.js
│   └── app.js
├── images/
├── server.js
└── package.json
```

---

<a id="getting-started"></a>
## 🚀 Getting Started

### Prerequisites

- Node.js v18+
- MongoDB Atlas account
- Google Cloud project with Gmail API enabled (for email notifications)

### Installation

```bash
# Clone the repository
git clone https://github.com/Maaz-tariq/Backend-Ledger.git
cd Backend-Ledger

# Install dependencies
npm install

# Create a .env file (see Environment Variables below)

# Start development server
npm run dev
```
---

<a id="environment-variables"></a>
## 🔑 Environment Variables

Create a `.env` file in the root directory:

```env
# MongoDB (transactions need a replica set; Atlas provides one)
MONGO_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/ledger

# JWT
JWT_SECRET=your_super_secret_jwt_key

# Google Gmail OAuth2 (Nodemailer)
EMAIL_USER=your_email@gmail.com
CLIENT_ID=your_google_client_id
CLIENT_SECRET=your_google_client_secret
REFRESH_TOKEN=your_refresh_token
```

The server runs on port `3000`.

> ⚠️ Never commit your `.env` file. Add it to `.gitignore`.

---

<a id="api-reference"></a>
## 📡 API Reference

> **Protected routes** accept the `token` cookie set at register/login, or an `Authorization: Bearer <token>` header.

---

<a id="auth-routes"></a>
### 🔐 Auth Routes

**Base:** `/api/auth`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/register` | ❌ | Register a new user |
| POST | `/login` | ❌ | Log in and receive the token cookie |
| POST | `/logout` | 🍪 Cookie | Blacklist the token in the cookie |

#### Register
```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "secret123"
}
```

**Response** (the token is set as an HTTP-only cookie):
```json
{
  "message": "user created successfully",
  "user": { "_id": "<user_id>", "email": "john@example.com", "name": "John Doe" }
}
```

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "secret123"
}
```

**Response:**
```json
{
  "message": "user logged in successfully",
  "user": { "_id": "<user_id>", "email": "john@example.com", "name": "John Doe" }
}
```

**Register — `200 OK`**
![Register](./images/Register.png)

**Login — `200 OK`**
![Login](./images/Login.png)

**📧 Email Notification on Registration**
![Email Notification](./images/SignIn%20Mail.png)


---

<a id="account-routes"></a>
### 🏦 Account Routes

**Base:** `/api/account`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/create-account` | ✅ User | Create a new bank account |
| GET | `/` | ✅ User | Get an account of the logged-in user |
| GET | `/balance/:accountId` | ✅ User | Get the balance via ledger aggregation |

> 💡 Balance is computed using a **MongoDB Aggregation Pipeline** over all credit and debit ledger entries — not read from a stored field.

#### Create Account
```http
POST /api/account/create-account
Authorization: Bearer <token>
```

#### Get Balance
```http
GET /api/account/balance/:accountId
Authorization: Bearer <token>
```

**Response:**
```json
{
  "accountId": "<account_id>",
  "balance": 15000
}
```

**Create Account — `201 Created`**
![Create Account](./images/Account%20Creation.png)

**Get Balance — `200 OK`**
![Get Balance](./images/Get%20Balance.png)

---

<a id="transaction-routes"></a>
### 💸 Transaction Routes

**Base:** `/api/transaction`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/` | ✅ User | Transfer funds from your own account |
| POST | `/system/initial-funds` | ✅ System | Add initial funds to an account |

#### Transfer Funds
```http
POST /api/transaction
Authorization: Bearer <token>
Content-Type: application/json

{
  "fromAccount": "<account_id>",
  "toAccount": "<account_id>",
  "amount": 500,
  "idempotencyKey": "unique-key-12345"
}
```

**Response:**
```json
{
  "message": "Transaction processed successfully",
  "transaction": { "_id": "<transaction_id>", "status": "COMPLETED", "amount": 500 }
}
```

#### Initial Funds *(System User Only)*

The user needs `systemUser: true` (set directly in the database) and an account of their own.

```http
POST /api/transaction/system/initial-funds
Authorization: Bearer <system_token>
Content-Type: application/json

{
  "toAccount": "<account_id>",
  "amount": 10000,
  "idempotencyKey": "initial-fund-001"
}
```

**Initial Funds — `200 OK`**
![Initial Funds](./images/Initial%20Fund%20Creation.png)

**Transfer Funds — `200 OK`**
![Transfer](./images/Transaction.png)

**📧 Email Alert on Transfer**
![Transaction Email](./images/Transaction%20mail.png)

---

<a id="how-the-ledger-system-works"></a>
## 📒 How the Ledger System Works

Instead of storing a `balance` field directly on an account, every financial event is stored as a **Ledger Entry**:

```
Account Created
      │
      ▼
Initial Funds Added → Ledger Entry { type: "CREDITED", amount: 10000 }
      │
      ▼
Transfer of ₹500  → Ledger Entry { type: "DEBITED",  amount: 500, account: A }
                  → Ledger Entry { type: "CREDITED", amount: 500, account: B }
      │
      ▼
Balance Query
  = SUM(all credits) - SUM(all debits)
  = Calculated via MongoDB Aggregation Pipeline
```

**Why this matters:**
- ✅ Full audit trail of every rupee
- ✅ Balance is always derivable from history
- ✅ No separate balance field to fall out of sync

---

<a id="idempotency-keys"></a>
## 🔁 Idempotency Keys

To prevent duplicate transactions (e.g., if a client retries a failed request), every transfer request accepts an `idempotencyKey`.

```
Client sends Transfer Request with idempotencyKey: "order-pay-001"
      │
      ▼
Server checks: Has this key been processed before?
      │
      ├── YES → Return its status (no duplicate transaction)
      │
      └── NO  → Process transaction, store key, return response
```

This ensures that network retries don't result in double charges.

---

## ☁️ Deployment

This API is deployed on **Render**.

Key deployment practices followed:
- All secrets stored as **environment variables** on Render dashboard
- `node_modules/` and `.env` excluded via `.gitignore`

---

<a id="license"></a>
## 📄 License

MIT © [Maaz Tariq](https://github.com/Maaz-tariq)

---

<p align="center">Built with ❤️ using ledger-based accounting principles</p>
