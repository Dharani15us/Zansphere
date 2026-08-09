const balanceService = require('../services/balance.service');
const { sendSuccess } = require('../utils/responseHandler');

class BalanceController {
  async getBalances(req, res, next) {
    try {
      const balances = await balanceService.getGroupBalances(req.params.id);
      return sendSuccess(res, balances, 200);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new BalanceController();
