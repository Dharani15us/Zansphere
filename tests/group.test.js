const request = require('supertest');
const app = require('../src/app');
const { setupTestDb, clearTestDb } = require('./setup');

describe('Group API Endpoints', () => {
  beforeAll(async () => {
    await setupTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
  });

  test('POST /groups - Should create a new group', async () => {
    const res = await request(app)
      .post('/groups')
      .send({ name: 'Goa Trip', description: 'Beach vacation' });

    expect(res.statusCode).toEqual(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('id');
    expect(res.body.data.name).toBe('Goa Trip');
  });

  test('POST /groups - Should return 400 when group name is missing', async () => {
    const res = await request(app)
      .post('/groups')
      .send({ description: 'No name' });

    expect(res.statusCode).toEqual(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBeDefined();
  });

  test('GET /groups/:id - Should get group details with members', async () => {
    const createRes = await request(app)
      .post('/groups')
      .send({ name: 'Roommates', description: 'Rent and utilities' });

    const groupId = createRes.body.data.id;

    const res = await request(app).get(`/groups/${groupId}`);

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBe(groupId);
    expect(res.body.data.members).toBeDefined();
  });

  test('PUT /groups/:id - Should update group details', async () => {
    const createRes = await request(app)
      .post('/groups')
      .send({ name: 'Old Name' });

    const groupId = createRes.body.data.id;

    const res = await request(app)
      .put(`/groups/${groupId}`)
      .send({ name: 'New Updated Name', description: 'Updated desc' });

    expect(res.statusCode).toEqual(200);
    expect(res.body.data.name).toBe('New Updated Name');
  });

  test('DELETE /groups/:id - Should delete a group', async () => {
    const createRes = await request(app)
      .post('/groups')
      .send({ name: 'Temporary Group' });

    const groupId = createRes.body.data.id;

    const res = await request(app).delete(`/groups/${groupId}`);

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);

    const getRes = await request(app).get(`/groups/${groupId}`);
    expect(getRes.statusCode).toEqual(404);
  });
});
