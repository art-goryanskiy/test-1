import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import request from 'supertest';
import app from '../index.js';
import { query, pool } from '../db/client.js';

const API = request(app);

async function getAuthToken(login, password) {
  const res = await API.post('/api/auth/login').send({ login, password });
  assert.strictEqual(res.status, 200);
  return res.body.token;
}

describe('Requests API', () => {
  let requestId;

  before(async () => {
    const { rows } = await query(`
      INSERT INTO requests (client_name, phone, address, problem_text, status)
      VALUES ('Test Client', '+7 999 000-00-00', 'Test St, 1', 'Test problem', 'new')
      RETURNING id
    `);
    requestId = rows[0]?.id;
  });

  after(async () => {
    if (requestId) await query('DELETE FROM requests WHERE client_name = $1', ['Test Client']);
    await pool.end();
  });

  it('POST /api/requests creates request and it exists in DB', async () => {
    const res = await API.post('/api/requests').send({
      clientName: 'E2E Client',
      phone: '+7 999 111-11-11',
      address: 'Address 1',
      problemText: 'Broken pipe',
    });
    assert.strictEqual(res.status, 201);
    assert.ok(res.body.id);
    assert.strictEqual(res.body.clientName, 'E2E Client');
    assert.strictEqual(res.body.status, 'new');

    const { rows } = await query('SELECT id, client_name, status FROM requests WHERE id = $1', [res.body.id]);
    assert.strictEqual(rows.length, 1);
    assert.strictEqual(rows[0].client_name, 'E2E Client');
    assert.strictEqual(rows[0].status, 'new');

    await query('DELETE FROM requests WHERE id = $1', [res.body.id]);
  });

  it('PATCH /api/requests/:id/take returns 409 on concurrent take', async () => {
    const masterToken = await getAuthToken('master1', 'master123');
    await query(
      "UPDATE requests SET status = 'assigned', assigned_to = 2 WHERE id = $1",
      [requestId]
    );

    const [res1, res2] = await Promise.all([
      API.patch(`/api/requests/${requestId}/take`).set('Authorization', `Bearer ${masterToken}`),
      API.patch(`/api/requests/${requestId}/take`).set('Authorization', `Bearer ${masterToken}`),
    ]);

    const statuses = [res1.status, res2.status].sort();
    assert.ok(statuses.includes(200), 'One request must succeed with 200');
    assert.ok(statuses.includes(409), 'One request must fail with 409 Conflict');
  });
});
