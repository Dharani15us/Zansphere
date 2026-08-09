const settlementService = require('../services/settlement.service');
const { sendSuccess } = require('../utils/responseHandler');

class SettlementController {
  async getSettlement(req, res, next) {
    try {
      const settlement = await settlementService.getGroupSettlement(req.params.id);
      return sendSuccess(res, settlement, 200);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new SettlementController();
