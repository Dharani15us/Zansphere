const balanceService = require('./balance.service');
const { calculateOptimizedSettlement } = require('../utils/settlementOptimizer');

class SettlementService {
  async getGroupSettlement(groupId) {
    const { members } = await balanceService.getGroupBalances(groupId);
    const settlements = calculateOptimizedSettlement(members);

    return {
      groupId: parseInt(groupId, 10),
      totalTransactions: settlements.length,
      settlements
    };
  }
}

module.exports = new SettlementService();
