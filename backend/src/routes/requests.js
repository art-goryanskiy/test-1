import express from 'express';
import { requireAuth, requireRole, loadUser } from '../middleware/auth.js';
import * as requestsService from '../services/requests.js';
import { logRequestEvent } from '../utils/events.js';

const router = express.Router();

// Public: create request (no auth)
router.post('/', async (req, res, next) => {
  try {
    const { clientName, phone, address, problemText } = req.body;
    if (!clientName || !phone || !address || !problemText) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'clientName, phone, address, problemText are required',
      });
    }
    const request = await requestsService.createRequest({
      clientName: String(clientName).trim(),
      phone: String(phone).trim(),
      address: String(address).trim(),
      problemText: String(problemText).trim(),
    });
    await logRequestEvent(request.id, 'created', null, {}).catch(() => {});
    res.status(201).json(request);
  } catch (e) {
    next(e);
  }
});

// List: optional auth; dispatcher sees all, master sees assigned
router.get('/', requireAuth, loadUser, async (req, res, next) => {
  try {
    const filters = {};
    if (req.query.status) filters.status = req.query.status;
    if (req.role === 'master') filters.assignedTo = req.userId;
    const list = await requestsService.listRequests(filters);
    res.status(200).json(list);
  } catch (e) {
    next(e);
  }
});

// Assign: dispatcher only
router.patch('/:id/assign', requireAuth, requireRole('dispatcher'), loadUser, async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { masterId } = req.body;
    if (!Number.isInteger(id) || !masterId) {
      return res.status(400).json({ error: 'Bad Request', message: 'id and masterId required' });
    }
    const request = await requestsService.assignRequest(id, masterId);
    if (!request) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Request not found or not in status new',
      });
    }
    await logRequestEvent(id, 'assigned', req.userId, { masterId }).catch(() => {});
    res.status(200).json(request);
  } catch (e) {
    next(e);
  }
});

// Cancel: dispatcher only
router.patch('/:id/cancel', requireAuth, requireRole('dispatcher'), async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: 'Bad Request', message: 'Invalid id' });
    }
    const request = await requestsService.cancelRequest(id);
    if (!request) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Request not found or cannot be canceled',
      });
    }
    await logRequestEvent(id, 'canceled', req.userId, {}).catch(() => {});
    res.status(200).json(request);
  } catch (e) {
    next(e);
  }
});

// Take: master only (optimistic lock, 409 on conflict)
router.patch('/:id/take', requireAuth, requireRole('master'), async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: 'Bad Request', message: 'Invalid id' });
    }
    const { result, code } = await requestsService.takeRequest(id, req.userId);
    if (code === 404) {
      return res.status(404).json({ error: 'Not Found', message: 'Request not found' });
    }
    if (code === 409) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'Request already taken or not assigned to you',
      });
    }
    await logRequestEvent(id, 'taken', req.userId, {}).catch(() => {});
    res.status(200).json(result);
  } catch (e) {
    next(e);
  }
});

// Done: master only
router.patch('/:id/done', requireAuth, requireRole('master'), async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: 'Bad Request', message: 'Invalid id' });
    }
    const request = await requestsService.doneRequest(id, req.userId);
    if (!request) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Request not found or not in progress by you',
      });
    }
    await logRequestEvent(id, 'done', req.userId, {}).catch(() => {});
    res.status(200).json(request);
  } catch (e) {
    next(e);
  }
});

export { router as requestsRouter };
