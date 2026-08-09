const db = require('../config/database');

class ExpenseRepository {
  async createExpenseWithSplits({ groupId, description, amount, payerId, splitType, splits }) {
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      // Insert expense
      const [expenseResult] = await connection.query(
        'INSERT INTO expenses (group_id, description, amount, payer_id, split_type) VALUES (?, ?, ?, ?, ?)',
        [groupId, description, amount, payerId, splitType]
      );
      const expenseId = expenseResult.insertId;

      // Insert splits
      for (const split of splits) {
        await connection.query(
          'INSERT INTO expense_splits (expense_id, member_id, amount, percentage) VALUES (?, ?, ?, ?)',
          [expenseId, split.memberId, split.amount, split.percentage || null]
        );
      }

      await connection.commit();
      connection.release();

      return this.findById(expenseId);
    } catch (error) {
      await connection.rollback();
      connection.release();
      throw error;
    }
  }

  async findById(expenseId) {
    const [expenseRows] = await db.query(
      `SELECT e.id, e.group_id as groupId, e.description, e.amount, e.payer_id as payerId, 
              m.name as payerName, e.split_type as splitType, e.created_at as createdAt
       FROM expenses e
       JOIN members m ON e.payer_id = m.id
       WHERE e.id = ?`,
      [expenseId]
    );

    if (expenseRows.length === 0) return null;

    const expense = expenseRows[0];

    const [splitRows] = await db.query(
      `SELECT es.id, es.member_id as memberId, m.name as memberName, es.amount, es.percentage
       FROM expense_splits es
       JOIN members m ON es.member_id = m.id
       WHERE es.expense_id = ?`,
      [expenseId]
    );

    expense.splits = splitRows.map(s => ({
      memberId: s.memberId,
      memberName: s.memberName,
      amount: parseFloat(s.amount),
      percentage: s.percentage !== null ? parseFloat(s.percentage) : null
    }));

    expense.amount = parseFloat(expense.amount);

    return expense;
  }

  async findByGroupId(groupId) {
    const [expenseRows] = await db.query(
      `SELECT e.id, e.group_id as groupId, e.description, e.amount, e.payer_id as payerId, 
              m.name as payerName, e.split_type as splitType, e.created_at as createdAt
       FROM expenses e
       JOIN members m ON e.payer_id = m.id
       WHERE e.group_id = ?
       ORDER BY e.id DESC`,
      [groupId]
    );

    if (expenseRows.length === 0) return [];

    const expenseIds = expenseRows.map(e => e.id);
    const placeholders = expenseIds.map(() => '?').join(',');
    const [splitRows] = await db.query(
      `SELECT es.expense_id as expenseId, es.member_id as memberId, m.name as memberName, es.amount, es.percentage
       FROM expense_splits es
       JOIN members m ON es.member_id = m.id
       WHERE es.expense_id IN (${placeholders})`,
      expenseIds
    );

    const splitsByExpenseId = {};
    for (const s of splitRows) {
      if (!splitsByExpenseId[s.expenseId]) {
        splitsByExpenseId[s.expenseId] = [];
      }
      splitsByExpenseId[s.expenseId].push({
        memberId: s.memberId,
        memberName: s.memberName,
        amount: parseFloat(s.amount),
        percentage: s.percentage !== null ? parseFloat(s.percentage) : null
      });
    }

    return expenseRows.map(e => ({
      id: e.id,
      groupId: e.groupId,
      description: e.description,
      amount: parseFloat(e.amount),
      payerId: e.payerId,
      payerName: e.payerName,
      splitType: e.splitType,
      createdAt: e.createdAt,
      splits: splitsByExpenseId[e.id] || []
    }));
  }
}

module.exports = new ExpenseRepository();
