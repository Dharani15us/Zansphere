const db = require('../config/database');

class MemberRepository {
  async create({ groupId, name, email }) {
    const [result] = await db.query(
      'INSERT INTO members (group_id, name, email) VALUES (?, ?, ?)',
      [groupId, name, email]
    );
    return this.findById(result.insertId);
  }

  async findById(id) {
    const [rows] = await db.query(
      'SELECT id, group_id, name, email, created_at FROM members WHERE id = ?',
      [id]
    );
    return rows[0] || null;
  }

  async findByGroupId(groupId) {
    const [rows] = await db.query(
      'SELECT id, group_id, name, email, created_at FROM members WHERE group_id = ? ORDER BY id ASC',
      [groupId]
    );
    return rows;
  }

  async findByEmailInGroup(groupId, email) {
    const [rows] = await db.query(
      'SELECT id, group_id, name, email FROM members WHERE group_id = ? AND LOWER(email) = LOWER(?)',
      [groupId, email]
    );
    return rows[0] || null;
  }

  async findByNameInGroup(groupId, name) {
    const [rows] = await db.query(
      'SELECT id, group_id, name, email FROM members WHERE group_id = ? AND LOWER(name) = LOWER(?)',
      [groupId, name]
    );
    return rows[0] || null;
  }

  async isMemberInGroup(memberId, groupId) {
    const [rows] = await db.query(
      'SELECT id FROM members WHERE id = ? AND group_id = ?',
      [memberId, groupId]
    );
    return rows.length > 0;
  }

  async getMemberExpenseCount(memberId) {
    // Count expenses paid by member OR involved in expense splits
    const [paidRows] = await db.query(
      'SELECT COUNT(*) as count FROM expenses WHERE payer_id = ?',
      [memberId]
    );
    const [splitRows] = await db.query(
      'SELECT COUNT(*) as count FROM expense_splits WHERE member_id = ?',
      [memberId]
    );
    return (paidRows[0].count || 0) + (splitRows[0].count || 0);
  }

  async delete(id) {
    const [result] = await db.query('DELETE FROM members WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }
}

module.exports = new MemberRepository();
