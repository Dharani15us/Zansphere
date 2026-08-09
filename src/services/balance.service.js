const groupRepository = require('../repositories/group.repository');
const memberRepository = require('../repositories/member.repository');
const expenseRepository = require('../repositories/expense.repository');
const AppError = require('../utils/appError');

class BalanceService {
  async getGroupBalances(groupId) {
    const group = await groupRepository.findById(groupId);
    if (!group) {
      throw AppError.notFound(`Group with ID ${groupId} not found`);
    }

    const members = await memberRepository.findByGroupId(groupId);
    const expenses = await expenseRepository.findByGroupId(groupId);

    // Map members by ID for fast lookup
    const memberMap = {};
    const netBalanceMap = {};
    const debtMatrix = {}; // debtMatrix[fromId][toId] = totalOwedAmount

    for (const m of members) {
      memberMap[m.id] = m.name;
      netBalanceMap[m.id] = 0;
      debtMatrix[m.id] = {};
    }

    // Process each expense to compute net balances & pairwise debts
    for (const expense of expenses) {
      const payerId = expense.payerId;

      for (const split of expense.splits) {
        const participantId = split.memberId;
        const splitAmount = split.amount;

        // Ensure participant exists in balance map
        if (netBalanceMap[participantId] === undefined) {
          netBalanceMap[participantId] = 0;
          debtMatrix[participantId] = {};
        }

        // Net balance: Payer gains (+ splitAmount), participant loses (- splitAmount)
        if (participantId !== payerId) {
          netBalanceMap[payerId] = (netBalanceMap[payerId] || 0) + splitAmount;
          netBalanceMap[participantId] = (netBalanceMap[participantId] || 0) - splitAmount;

          // Record pairwise debt: participant owes payer
          if (!debtMatrix[participantId][payerId]) {
            debtMatrix[participantId][payerId] = 0;
          }
          debtMatrix[participantId][payerId] += splitAmount;
        }
      }
    }

    // Format net balances
    const memberBalances = members.map(m => ({
      memberId: m.id,
      name: m.name,
      netBalance: Math.round((netBalanceMap[m.id] || 0) * 100) / 100
    }));

    // Calculate pairwise balances (simplifying mutual debts between two members)
    const processedPairs = new Set();
    const pairwiseBalances = [];

    const memberIds = members.map(m => m.id);

    for (let i = 0; i < memberIds.length; i++) {
      for (let j = i + 1; j < memberIds.length; j++) {
        const m1 = memberIds[i];
        const m2 = memberIds[j];

        const owes1To2 = (debtMatrix[m1] && debtMatrix[m1][m2]) || 0;
        const owes2To1 = (debtMatrix[m2] && debtMatrix[m2][m1]) || 0;

        if (owes1To2 > owes2To1) {
          const diff = Math.round((owes1To2 - owes2To1) * 100) / 100;
          if (diff > 0) {
            pairwiseBalances.push({
              fromMemberId: m1,
              fromName: memberMap[m1],
              toMemberId: m2,
              toName: memberMap[m2],
              amount: diff
            });
          }
        } else if (owes2To1 > owes1To2) {
          const diff = Math.round((owes2To1 - owes1To2) * 100) / 100;
          if (diff > 0) {
            pairwiseBalances.push({
              fromMemberId: m2,
              fromName: memberMap[m2],
              toMemberId: m1,
              toName: memberMap[m1],
              amount: diff
            });
          }
        }
      }
    }

    return {
      members: memberBalances,
      balances: pairwiseBalances
    };
  }
}

module.exports = new BalanceService();
