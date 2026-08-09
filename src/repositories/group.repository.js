const db = require('../config/database');

class GroupRepository {
  async create({ name, description }) {
    const [result] = await db.query(
      'INSERT INTO groups (name, description) VALUES (?, ?)',
      [name, description || null]
    );
    return this.findById(result.insertId);
  }

  async findById(id) {
    const [rows] = await db.query(
      'SELECT id, name, description, created_at, updated_at FROM groups WHERE id = ?',
      [id]
    );
    return rows[0] || null;
  }

  async update(id, { name, description }) {
    await db.query(
      'UPDATE groups SET name = ?, description = ? WHERE id = ?',
      [name, description || null, id]
    );
    return this.findById(id);
  }

  async delete(id) {
    const [result] = await db.query('DELETE FROM groups WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }

  async findAll() {
    const [rows] = await db.query('SELECT id, name, description, created_at, updated_at FROM groups ORDER BY id DESC');
    return rows;
  }
}

module.exports = new GroupRepository();
