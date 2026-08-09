const groupRepository = require('../repositories/group.repository');
const memberRepository = require('../repositories/member.repository');
const expenseRepository = require('../repositories/expense.repository');
const AppError = require('../utils/appError');

class ExpenseService {
  async createExpense(groupId, { description, amount, payerId, splitType, splitData }) {
    // 1. Check if group exists
    const group = await groupRepository.findById(groupId);
    if (!group) {
      throw AppError.notFound(`Group with ID ${groupId} not found`);
    }

    // 2. Basic validations
    if (!description || typeof description !== 'string' || !description.trim()) {
      throw AppError.badRequest('Expense description is required');
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      throw AppError.badRequest('Expense amount must be a positive number (> 0)');
    }

    if (!payerId) {
      throw AppError.badRequest('payerId is required');
    }

    const validSplitTypes = ['equal', 'percentage', 'exact'];
    if (!validSplitTypes.includes(splitType)) {
      throw AppError.badRequest(`splitType must be one of: ${validSplitTypes.join(', ')}`);
    }

    if (!Array.isArray(splitData) || splitData.length === 0) {
      throw AppError.badRequest('splitData must be a non-empty array');
    }

    // 3. Verify payer belongs to group
    const payerBelongs = await memberRepository.isMemberInGroup(payerId, groupId);
    if (!payerBelongs) {
      throw AppError.badRequest(`Payer with ID ${payerId} does not belong to group ${groupId}`);
    }

    // Normalize participants list & check duplicates
    const participantIds = [];
    const normalizedSplits = [];

    for (const item of splitData) {
      let mId;
      if (typeof item === 'object' && item !== null) {
        mId = parseInt(item.memberId, 10);
      } else {
        mId = parseInt(item, 10);
      }

      if (isNaN(mId)) {
        throw AppError.badRequest('Invalid memberId in splitData');
      }

      if (participantIds.includes(mId)) {
        throw AppError.badRequest(`Duplicate participant ID ${mId} found in splitData`);
      }

      // Check member belongs to group
      const belongs = await memberRepository.isMemberInGroup(mId, groupId);
      if (!belongs) {
        throw AppError.badRequest(`Participant with ID ${mId} does not belong to group ${groupId}`);
      }

      participantIds.push(mId);
      normalizedSplits.push({ memberId: mId, rawItem: item });
    }

    // 4. Calculate splits based on splitType
    const processedSplits = [];

    if (splitType === 'equal') {
      const count = normalizedSplits.length;
      const baseShare = Math.floor((numAmount / count) * 100) / 100;
      let totalCalculated = baseShare * count;
      let remainder = Math.round((numAmount - totalCalculated) * 100) / 100;

      for (let i = 0; i < count; i++) {
        let share = baseShare;
        if (remainder > 0) {
          share = Math.round((share + 0.01) * 100) / 100;
          remainder = Math.round((remainder - 0.01) * 100) / 100;
        }
        processedSplits.push({
          memberId: normalizedSplits[i].memberId,
          amount: share,
          percentage: null
        });
      }
    } else if (splitType === 'percentage') {
      let totalPercentage = 0;
      for (const item of normalizedSplits) {
        const pct = parseFloat(item.rawItem.percentage);
        if (isNaN(pct) || pct < 0) {
          throw AppError.badRequest(`Invalid percentage value for member ID ${item.memberId}`);
        }
        totalPercentage += pct;
      }

      // Round to prevent floating point inaccuracies
      totalPercentage = Math.round(totalPercentage * 100) / 100;
      if (totalPercentage !== 100) {
        throw AppError.badRequest(`Total percentages must sum to 100%. Received: ${totalPercentage}%`);
      }

      let totalCalculatedAmount = 0;
      for (let i = 0; i < normalizedSplits.length; i++) {
        const pct = parseFloat(normalizedSplits[i].rawItem.percentage);
        const share = Math.round((numAmount * (pct / 100)) * 100) / 100;
        totalCalculatedAmount += share;

        processedSplits.push({
          memberId: normalizedSplits[i].memberId,
          amount: share,
          percentage: pct
        });
      }

      // Adjust minor 1-cent discrepancy if any
      totalCalculatedAmount = Math.round(totalCalculatedAmount * 100) / 100;
      const diff = Math.round((numAmount - totalCalculatedAmount) * 100) / 100;
      if (diff !== 0 && processedSplits.length > 0) {
        processedSplits[0].amount = Math.round((processedSplits[0].amount + diff) * 100) / 100;
      }
    } else if (splitType === 'exact') {
      let totalExactAmount = 0;
      for (const item of normalizedSplits) {
        const amt = parseFloat(item.rawItem.amount);
        if (isNaN(amt) || amt < 0) {
          throw AppError.badRequest(`Invalid exact amount for member ID ${item.memberId}`);
        }
        totalExactAmount += amt;
        processedSplits.push({
          memberId: item.memberId,
          amount: amt,
          percentage: null
        });
      }

      totalExactAmount = Math.round(totalExactAmount * 100) / 100;
      if (totalExactAmount !== numAmount) {
        throw AppError.badRequest(
          `Sum of exact splits (${totalExactAmount}) must equal total expense amount (${numAmount})`
        );
      }
    }

    // 5. Create expense and splits in a database transaction
    return expenseRepository.createExpenseWithSplits({
      groupId,
      description: description.trim(),
      amount: numAmount,
      payerId,
      splitType,
      splits: processedSplits
    });
  }

  async getExpensesByGroupId(groupId) {
    const group = await groupRepository.findById(groupId);
    if (!group) {
      throw AppError.notFound(`Group with ID ${groupId} not found`);
    }
    return expenseRepository.findByGroupId(groupId);
  }
}

module.exports = new ExpenseService();
