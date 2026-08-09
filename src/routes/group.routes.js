const express = require('express');
const router = express.Router();

const groupController = require('../controllers/group.controller');
const memberController = require('../controllers/member.controller');
const expenseController = require('../controllers/expense.controller');
const balanceController = require('../controllers/balance.controller');
const settlementController = require('../controllers/settlement.controller');

const {
  validateGroup,
  validateGroupUpdate,
  validateMember,
  validateExpense
} = require('../middleware/validation.middleware');

// Group Routes
router.post('/', validateGroup, groupController.createGroup);
router.get('/', groupController.getAllGroups);
router.get('/:id', groupController.getGroupById);
router.put('/:id', validateGroupUpdate, groupController.updateGroup);
router.delete('/:id', groupController.deleteGroup);

// Member Routes
router.post('/:id/members', validateMember, memberController.addMember);
router.get('/:id/members', memberController.getMembers);
router.delete('/:id/members/:memberId', memberController.deleteMember);

// Expense Routes
router.post('/:id/expenses', validateExpense, expenseController.createExpense);
router.get('/:id/expenses', expenseController.getExpenses);

// Balance Route
router.get('/:id/balances', balanceController.getBalances);

// Settlement Route
router.get('/:id/settlement', settlementController.getSettlement);

module.exports = router;
