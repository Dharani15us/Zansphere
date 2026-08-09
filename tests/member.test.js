const request = require('supertest');
const app = require('../src/app');
const { setupTestDb, clearTestDb } = require('./setup');

describe('Member API Endpoints', () => {
  let groupId;

  beforeAll(async () => {
    await setupTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
    const gRes = await request(app).post('/groups').send({ name: 'Test Group' });
    groupId = gRes.body.data.id;
  });

  test('POST /groups/:id/members - Should add members to group', async () => {
    const res = await request(app)
      .post(`/groups/${groupId}/members`)
      .send({ name: 'Alice', email: 'alice@example.com' });

    expect(res.statusCode).toEqual(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe('Alice');
  });

  test('POST /groups/:id/members - Should prevent duplicate email in same group', async () => {
    await request(app)
      .post(`/groups/${groupId}/members`)
      .send({ name: 'Alice', email: 'alice@example.com' });

    const res = await request(app)
      .post(`/groups/${groupId}/members`)
      .send({ name: 'Alice 2', email: 'alice@example.com' });

    expect(res.statusCode).toEqual(409);
    expect(res.body.success).toBe(false);
  });

  test('POST /groups/:id/members - Should prevent duplicate name in same group', async () => {
    await request(app)
      .post(`/groups/${groupId}/members`)
      .send({ name: 'Alice', email: 'alice1@example.com' });

    const res = await request(app)
      .post(`/groups/${groupId}/members`)
      .send({ name: 'Alice', email: 'alice2@example.com' });

    expect(res.statusCode).toEqual(409);
    expect(res.body.success).toBe(false);
  });

  test('DELETE /groups/:id/members/:memberId - Should delete member if no balance/expenses exist', async () => {
    const mRes = await request(app)
      .post(`/groups/${groupId}/members`)
      .send({ name: 'Bob', email: 'bob@example.com' });

    const memberId = mRes.body.data.id;

    const res = await request(app).delete(`/groups/${groupId}/members/${memberId}`);
    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
  });
});
