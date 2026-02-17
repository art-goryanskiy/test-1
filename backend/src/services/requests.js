import { query, pool } from '../db/client.js';

export async function createRequest(data) {
  const { rows } = await query(`
    INSERT INTO requests (client_name, phone, address, problem_text, status)
    VALUES ($1, $2, $3, $4, 'new')
    RETURNING id, client_name AS "clientName", phone, address, problem_text AS "problemText",
              status, assigned_to AS "assignedTo", version, created_at AS "createdAt", updated_at AS "updatedAt"
  `, [data.clientName, data.phone, data.address, data.problemText]);
  return rows[0];
}

export async function listRequests(filters = {}) {
  let sql = `
    SELECT r.id, r.client_name AS "clientName", r.phone, r.address, r.problem_text AS "problemText",
           r.status, r.assigned_to AS "assignedTo", r.version, r.created_at AS "createdAt", r.updated_at AS "updatedAt"
    FROM requests r
    WHERE 1=1
  `;
  const params = [];
  let i = 1;
  if (filters.status) {
    sql += ` AND r.status = $${i}`;
    params.push(filters.status);
    i++;
  }
  if (filters.assignedTo !== undefined) {
    if (filters.assignedTo === null) {
      sql += ` AND r.assigned_to IS NULL`;
    } else {
      sql += ` AND r.assigned_to = $${i}`;
      params.push(filters.assignedTo);
      i++;
    }
  }
  sql += ` ORDER BY r.created_at DESC`;
  const { rows } = await query(sql, params);
  return rows;
}

export async function getRequestById(id) {
  const { rows } = await query(`
    SELECT id, client_name AS "clientName", phone, address, problem_text AS "problemText",
           status, assigned_to AS "assignedTo", version, created_at AS "createdAt", updated_at AS "updatedAt"
    FROM requests WHERE id = $1
  `, [id]);
  return rows[0] || null;
}

export async function assignRequest(id, masterId) {
  const { rows } = await query(`
    UPDATE requests
    SET status = 'assigned', assigned_to = $2, updated_at = NOW()
    WHERE id = $1 AND status = 'new'
    RETURNING id, client_name AS "clientName", phone, address, problem_text AS "problemText",
              status, assigned_to AS "assignedTo", version, created_at AS "createdAt", updated_at AS "updatedAt"
  `, [id, masterId]);
  return rows[0] || null;
}

export async function cancelRequest(id) {
  const { rows } = await query(`
    UPDATE requests
    SET status = 'canceled', updated_at = NOW()
    WHERE id = $1 AND status IN ('new', 'assigned')
    RETURNING id, status, updated_at AS "updatedAt"
  `, [id]);
  return rows[0] || null;
}

/** Optimistic lock: only update if current version matches. Returns row or null; 409 if already taken. */
export async function takeRequest(id, masterId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: current } = await client.query(
      'SELECT id, version, status, assigned_to FROM requests WHERE id = $1 FOR UPDATE',
      [id]
    );
    if (!current.length) {
      await client.query('ROLLBACK');
      return { result: null, code: 404 };
    }
    const row = current[0];
    if (row.status !== 'assigned' || row.assigned_to !== masterId) {
      await client.query('ROLLBACK');
      return { result: null, code: 409 };
    }
    const { rows: updated } = await client.query(`
      UPDATE requests
      SET status = 'in_progress', version = version + 1, updated_at = NOW()
      WHERE id = $1 AND version = $2
      RETURNING id, client_name AS "clientName", phone, address, problem_text AS "problemText",
                status, assigned_to AS "assignedTo", version, created_at AS "createdAt", updated_at AS "updatedAt"
    `, [id, row.version]);
    await client.query('COMMIT');
    return { result: updated[0] || null, code: updated.length ? 200 : 409 };
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

export async function doneRequest(id, masterId) {
  const { rows } = await query(`
    UPDATE requests
    SET status = 'done', updated_at = NOW()
    WHERE id = $1 AND assigned_to = $2 AND status = 'in_progress'
    RETURNING id, client_name AS "clientName", phone, address, problem_text AS "problemText",
              status, assigned_to AS "assignedTo", version, created_at AS "createdAt", updated_at AS "updatedAt"
  `, [id, masterId]);
  return rows[0] || null;
}
