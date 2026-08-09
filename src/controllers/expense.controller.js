const expenseService = require('../services/expense.service');
const { sendSuccess } = require('../utils/responseHandler');

class ExpenseController {
  async createExpense(req, res, next) {
    try {
      const expense = await expenseService.createExpense(req.params.id, req.body);
      return sendSuccess(res, expense, 201);
    } catch (error) {
      next(error);
    }
  }

  async getExpenses(req, res, next) {
    try {
      const expenses = await expenseService.getExpensesByGroupId(req.params.id);
      return sendSuccess(res, expenses, 200);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new ExpenseController();
