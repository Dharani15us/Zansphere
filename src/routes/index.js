const express = require('express');
const router = express.Router();
const groupRoutes = require('./group.routes');

router.use('/groups', groupRoutes);

// Welcome root endpoint
router.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to Expense Split Management System REST API',
    documentation: 'See README.md or import postman_collection.json',
    endpoints: {
      health: 'GET /health',
      groups: 'GET /groups',
      createGroup: 'POST /groups',
      getGroup: 'GET /groups/:id',
      updateGroup: 'PUT /groups/:id',
      deleteGroup: 'DELETE /groups/:id',
      addMember: 'POST /groups/:id/members',
      getMembers: 'GET /groups/:id/members',
      deleteMember: 'DELETE /groups/:id/members/:memberId',
      addExpense: 'POST /groups/:id/expenses',
      getExpenses: 'GET /groups/:id/expenses',
      getBalances: 'GET /groups/:id/balances',
      getSettlement: 'GET /groups/:id/settlement'
    }
  });
});

// Health check endpoint
router.get('/health', (req, res) => {
  res.status(200).json({ success: true, message: 'Expense Split API is healthy' });
});

module.exports = router;
