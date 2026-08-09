const fs = require('fs');
const path = require('path');
const db = require('../config/database');

async function seed() {
  try {
    console.log('Seeding database...');
    const seedPath = path.join(__dirname, '../../database/seed.sql');
    const sql = fs.readFileSync(seedPath, 'utf8');

    const statements = sql
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0);

    for (const stmt of statements) {
      await db.query(stmt);
    }

    console.log('Seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
}

seed();
