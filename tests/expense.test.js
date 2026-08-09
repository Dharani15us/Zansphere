const request = require('supertest');
const app = require('../src/app');
const { setupTestDb, clearTestDb } = require('./setup');

describe('Expense, Balance and Settlement API Endpoints', () => {
  let groupId;
  let aliceId, bobId, charlieId;

  beforeAll(async () => {
    await setupTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
    const gRes = await request(app).post('/groups').send({ name: 'Goa Trip' });
    groupId = gRes.body.data.id;

    const m1 = await request(app).post(`/groups/${groupId}/members`).send({ name: 'Alice', email: 'alice@example.com' });
    const m2 = await request(app).post(`/groups/${groupId}/members`).send({ name: 'Bob', email: 'bob@example.com' });
    const m3 = await request(app).post(`/groups/${groupId}/members`).send({ name: 'Charlie', email: 'charlie@example.com' });

    aliceId = m1.body.data.id;
    bobId = m2.body.data.id;
    charlieId = m3.body.data.id;
  });

  test('POST /groups/:id/expenses - Equal Split (A pays 900 for A, B, C)', async () => {
    const res = await request(app)
      .post(`/groups/${groupId}/expenses`)
      .send({
        description: 'Dinner',
        amount: 900,
        payerId: aliceId,
        splitType: 'equal',
        splitData: [aliceId, bobId, charlieId]
      });

    expect(res.statusCode).toEqual(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.amount).toBe(900);
    expect(res.body.data.splits.length).toBe(3);

    res.body.data.splits.forEach(s => {
      expect(s.amount).toBe(300);
    });
  });

  test('POST /groups/:id/expenses - Percentage Split validation (must total 100%)', async () => {
    const invalidRes = await request(app)
      .post(`/groups/${groupId}/expenses`)
      .send({
        description: 'Hotel',
        amount: 1000,
        payerId: aliceId,
        splitType: 'percentage',
        splitData: [
          { memberId: aliceId, percentage: 50 },
          { memberId: bobId, percentage: 40 } // totals 90%
        ]
      });

    expect(invalidRes.statusCode).toEqual(400);
    expect(invalidRes.body.success).toBe(false);

    const validRes = await request(app)
      .post(`/groups/${groupId}/expenses`)
      .send({
        description: 'Hotel',
        amount: 1000,
        payerId: aliceId,
        splitType: 'percentage',
        splitData: [
          { memberId: aliceId, percentage: 50 },
          { memberId: bobId, percentage: 50 }
        ]
      });

    expect(validRes.statusCode).toEqual(201);
    expect(validRes.body.success).toBe(true);
  });

  test('POST /groups/:id/expenses - Exact Split validation (must sum to total amount)', async () => {
    const invalidRes = await request(app)
      .post(`/groups/${groupId}/expenses`)
      .send({
        description: 'Groceries',
        amount: 500,
        payerId: bobId,
        splitType: 'exact',
        splitData: [
          { memberId: bobId, amount: 200 },
          { memberId: charlieId, amount: 250 } // totals 450 != 500
        ]
      });

    expect(invalidRes.statusCode).toEqual(400);
    expect(invalidRes.body.success).toBe(false);

    const validRes = await request(app)
      .post(`/groups/${groupId}/expenses`)
      .send({
        description: 'Groceries',
        amount: 500,
        payerId: bobId,
        splitType: 'exact',
        splitData: [
          { memberId: bobId, amount: 200 },
          { memberId: charlieId, amount: 300 }
        ]
      });

    expect(validRes.statusCode).toEqual(201);
  });

  test('DELETE /groups/:id/members/:memberId - Should reject deleting member involved in expenses', async () => {
    await request(app)
      .post(`/groups/${groupId}/expenses`)
      .send({
        description: 'Lunch',
        amount: 300,
        payerId: aliceId,
        splitType: 'equal',
        splitData: [aliceId, bobId]
      });

    const res = await request(app).delete(`/groups/${groupId}/members/${bobId}`);
    expect(res.statusCode).toEqual(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('involved in existing expenses');
  });

  test('GET /groups/:id/balances - Calculate net balances and owes', async () => {
    // Alice pays 900 for Alice, Bob, Charlie (300 each) -> Bob owes Alice 300, Charlie owes Alice 300
    await request(app)
      .post(`/groups/${groupId}/expenses`)
      .send({
        description: 'Dinner',
        amount: 900,
        payerId: aliceId,
        splitType: 'equal',
        splitData: [aliceId, bobId, charlieId]
      });

    const res = await request(app).get(`/groups/${groupId}/balances`);

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);

    const aliceNet = res.body.data.members.find(m => m.memberId === aliceId);
    const bobNet = res.body.data.members.find(m => m.memberId === bobId);
    const charlieNet = res.body.data.members.find(m => m.memberId === charlieId);

    expect(aliceNet.netBalance).toBe(600);
    expect(bobNet.netBalance).toBe(-300);
    expect(charlieNet.netBalance).toBe(-300);

    expect(res.body.data.balances.length).toBe(2);
  });

  test('GET /groups/:id/settlement - Debt simplification optimization', async () => {
    // Expense 1: Alice pays 900 for Alice, Bob, Charlie (300 each)
    await request(app)
      .post(`/groups/${groupId}/expenses`)
      .send({
        description: 'Dinner',
        amount: 900,
        payerId: aliceId,
        splitType: 'equal',
        splitData: [aliceId, bobId, charlieId]
      });

    // Expense 2: Charlie pays 300 for Bob (Charlie pays 300, Bob owes Charlie 300)
    await request(app)
      .post(`/groups/${groupId}/expenses`)
      .send({
        description: 'Taxi',
        amount: 300,
        payerId: charlieId,
        splitType: 'exact',
        splitData: [{ memberId: bobId, amount: 300 }]
      });

    // Net Balances:
    // Alice: +600
    // Charlie: -300 (from dinner) + 300 (from taxi) = 0
    // Bob: -300 (from dinner) - 300 (from taxi) = -600
    // Optimized settlement: Bob pays Alice 600 directly (1 transaction instead of 2!)

    const res = await request(app).get(`/groups/${groupId}/settlement`);

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.settlements.length).toBe(1);

    const settlement = res.body.data.settlements[0];
    expect(settlement.fromMemberId).toBe(bobId);
    expect(settlement.toMemberId).toBe(aliceId);
    expect(settlement.amount).toBe(600);
  });
});
