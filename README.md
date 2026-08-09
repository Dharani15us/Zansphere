# Expense Split Management System (Splitwise Backend REST API)

A clean, modular, production-ready REST API for an Expense Split Management System (Splitwise clone) built with **Node.js**, **Express.js**, **MySQL**, **Joi**, and **Jest**.

---

## Features

1. **Groups Management**
   - Create, retrieve, update, and delete groups.

2. **Members Management**
   - Add members to a group.
   - List all members of a group.
   - Delete members safely (prevents duplicate members and prevents deleting members with active expenses/balances).

3. **Expense Splitting**
   - Create expenses supporting three split types:
     - **Equal**: Amount divided equally among participants.
     - **Percentage**: Custom percentages for each participant (must sum to 100%).
     - **Exact**: Specific dollar/rupee amounts per participant (must equal total expense amount).
   - Validates payer and participants belong to the group.
   - Enforces transactional atomic DB operations.

4. **Balances Engine**
   - Automatically calculates member net balances and pairwise debts.

5. **Settlement Optimization**
   - Implementation of the **Minimum Cash Flow Algorithm (Greedy)** to minimize total transactions required to settle group debts.

---

## Tech Stack & Architecture

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MySQL (`mysql2/promise`)
- **Validation**: Joi
- **Testing**: Jest + Supertest (with in-memory SQLite support for standalone test execution)
- **Architecture Pattern**: Controller - Service - Repository (CSR) architecture keeping business logic pure inside services.

```
src/
├── config/             # Database connection & env setup
├── controllers/        # Request handling & HTTP status responses
├── services/           # Core business logic, split math & debt algorithm
├── repositories/       # MySQL query execution & DB transactions
├── middleware/         # Input validation & centralized error handling
├── utils/              # AppError, response handlers, settlement optimizer
├── routes/             # Express API routes
└── server.js           # App entry point
```

---

## Getting Started

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **MySQL**: v8.0 or higher (or MariaDB)

---

### Installation & Setup

1. **Clone the repository and install dependencies**:
   ```bash
   git clone <repository-url>
   cd Zansphere
   npm install
   ```

2. **Configure Environment Variables**:
   Copy `.env.example` to `.env` and configure your MySQL credentials:
   ```env
   PORT=3000
   NODE_ENV=development
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=expense_splitter
   ```

3. **Run Database Migrations & Seeds**:
   ```bash
   # Create database tables
   npm run db:migrate

   # Populate with seed data
   npm run db:seed
   ```

4. **Start the Server**:
   ```bash
   # Development mode (with nodemon auto-reload)
   npm run dev

   # Production mode
   npm start
   ```
   The server will start at `http://localhost:3000`.

---

## Running Tests

Execute the automated test suite (runs group, member, expense, balance, and settlement unit/integration tests):
```bash
npm test
```

---

## API Documentation

All API responses follow a uniform JSON structure:

**Success Response**:
```json
{
  "success": true,
  "data": { ... }
}
```

**Error Response**:
```json
{
  "success": false,
  "message": "Error description message"
}
```

---

### 1. Groups

#### Create Group
- **POST** `/groups`
- **Body**:
  ```json
  {
    "name": "Goa Trip 2026",
    "description": "Vacation expenses for Goa trip"
  }
  ```

#### Get Group Details
- **GET** `/groups/:id`

#### Update Group
- **PUT** `/groups/:id`
- **Body**:
  ```json
  {
    "name": "Goa Trip - Summer 2026",
    "description": "Updated description"
  }
  ```

#### Delete Group
- **DELETE** `/groups/:id`

---

### 2. Members

#### Add Member
- **POST** `/groups/:id/members`
- **Body**:
  ```json
  {
    "name": "Alice",
    "email": "alice@example.com"
  }
  ```

#### List Group Members
- **GET** `/groups/:id/members`

#### Delete Member
- **DELETE** `/groups/:id/members/:memberId`
- *Note: Deletion will be rejected with HTTP 400 if the member has existing expense transactions.*

---

### 3. Expenses

#### Create Expense (Equal Split)
- **POST** `/groups/:id/expenses`
- **Body**:
  ```json
  {
    "description": "Dinner at Beach Shack",
    "amount": 900,
    "payerId": 1,
    "splitType": "equal",
    "splitData": [1, 2, 3]
  }
  ```

#### Create Expense (Percentage Split)
- **POST** `/groups/:id/expenses`
- **Body**:
  ```json
  {
    "description": "Hotel Suite",
    "amount": 1000,
    "payerId": 1,
    "splitType": "percentage",
    "splitData": [
      { "memberId": 1, "percentage": 50 },
      { "memberId": 2, "percentage": 30 },
      { "memberId": 3, "percentage": 20 }
    ]
  }
  ```

#### Create Expense (Exact Split)
- **POST** `/groups/:id/expenses`
- **Body**:
  ```json
  {
    "description": "Groceries",
    "amount": 500,
    "payerId": 2,
    "splitType": "exact",
    "splitData": [
      { "memberId": 1, "amount": 200 },
      { "memberId": 2, "amount": 300 }
    ]
  }
  ```

#### Get Group Expenses
- **GET** `/groups/:id/expenses`

---

### 4. Balances

#### Get Group Balances
- **GET** `/groups/:id/balances`
- **Response**:
  ```json
  {
    "success": true,
    "data": {
      "members": [
        { "memberId": 1, "name": "Alice", "netBalance": 600 },
        { "memberId": 2, "name": "Bob", "netBalance": -300 },
        { "memberId": 3, "name": "Charlie", "netBalance": -300 }
      ],
      "balances": [
        { "fromMemberId": 2, "fromName": "Bob", "toMemberId": 1, "toName": "Alice", "amount": 300 },
        { "fromMemberId": 3, "fromName": "Charlie", "toMemberId": 1, "toName": "Alice", "amount": 300 }
      ]
    }
  }
  ```

---

### 5. Settlement Optimization

#### Get Optimized Settlement
- **GET** `/groups/:id/settlement`
- **Response**:
  ```json
  {
    "success": true,
    "data": {
      "groupId": 1,
      "totalTransactions": 1,
      "settlements": [
        {
          "fromMemberId": 3,
          "fromName": "Charlie",
          "toMemberId": 1,
          "toName": "Alice",
          "amount": 300
        }
      ]
    }
  }
  ```

---

## Postman Collection

Import `postman_collection.json` into Postman to test all endpoints out-of-the-box. Environment variables `baseUrl`, `groupId`, and `memberId` are pre-configured.
