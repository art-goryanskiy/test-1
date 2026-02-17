import { query } from '../db/client.js';

/**
 * Append an audit event for a request.
 * Actions: created | assigned | taken | done | canceled
 * @param {number} requestId - requests.id
 * @param {string} action - created | assigned | taken | done | canceled
 * @param {number|null} performedBy - users.id (null for "created" by client)
 * @param {object} [details={}] - e.g. { masterId: 2 } for assigned
 */
export async function logRequestEvent(requestId, action, performedBy = null, details = {}) {
  await query(
    `INSERT INTO request_events (request_id, action, performed_by, details)
     VALUES ($1, $2, $3, $4)`,
    [requestId, action, performedBy, JSON.stringify(details)]
  );
}
