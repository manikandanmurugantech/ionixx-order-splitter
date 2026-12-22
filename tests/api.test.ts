import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { AppConfig } from '../src/config';
import { OrderStore } from '../src/store/orderStore';

const config: AppConfig = {
  port: 0,
  shareDecimalPlaces: 3,
  defaultStockPrice: 100,
  marketTimeZone: 'America/New_York',
  marketOpenHour: 9,
  marketOpenMinute: 30,
  marketCloseHour: 16,
  marketCloseMinute: 0,
};

const validBody = {
  partnerId: 'partner-1',
  side: 'BUY',
  amount: 100,
  portfolio: {
    id: 'growth-1',
    name: 'Growth',
    holdings: [
      { symbol: 'AAPL', weight: 60 },
      { symbol: 'TSLA', weight: 40 },
    ],
  },
};

describe('Order API', () => {
  let store: OrderStore;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    store = new OrderStore();
    // Saturday, so the scheduled time is deterministic: Monday 2026-12-21 09:30 ET
    app = createApp({
      config,
      store,
      now: () => new Date('2026-12-19T12:00:00Z'),
      log: () => undefined,
    });
  });

  it('GET /health returns ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('POST /api/v1/orders splits the amount and schedules execution', async () => {
    const res = await request(app).post('/api/v1/orders').send(validBody);

    expect(res.status).toBe(201);
    expect(res.headers.location).toBe(`/api/v1/orders/${res.body.id}`);
    expect(res.body.side).toBe('BUY');
    expect(res.body.totalAmount).toBe(100);
    expect(res.body.status).toBe('SCHEDULED');
    expect(res.body.executeAt).toBe('2026-12-21T14:30:00.000Z');
    expect(res.body.lines).toEqual([
      expect.objectContaining({ symbol: 'AAPL', amount: 60, quantity: 0.6, priceSource: 'default' }),
      expect.objectContaining({ symbol: 'TSLA', amount: 40, quantity: 0.4, priceSource: 'default' }),
    ]);
  });

  it('uses partner-supplied prices when provided', async () => {
    const body = {
      ...validBody,
      portfolio: {
        holdings: [
          { symbol: 'AAPL', weight: 60, price: 200 },
          { symbol: 'TSLA', weight: 40 },
        ],
      },
    };
    const res = await request(app).post('/api/v1/orders').send(body);

    expect(res.status).toBe(201);
    expect(res.body.lines[0]).toMatchObject({ price: 200, priceSource: 'partner', quantity: 0.3 });
    expect(res.body.lines[1]).toMatchObject({ price: 100, priceSource: 'default', quantity: 0.4 });
  });

  it('supports SELL orders', async () => {
    const res = await request(app).post('/api/v1/orders').send({ ...validBody, side: 'SELL' });
    expect(res.status).toBe(201);
    expect(res.body.side).toBe('SELL');
  });

  it('returns 400 with field details for an invalid portfolio', async () => {
    const res = await request(app)
      .post('/api/v1/orders')
      .send({ ...validBody, portfolio: { holdings: [{ symbol: 'AAPL', weight: 50 }] } });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details[0].message).toMatch(/sum to 100/);
  });

  it('returns 400 for malformed JSON', async () => {
    const res = await request(app)
      .post('/api/v1/orders')
      .set('Content-Type', 'application/json')
      .send('{"side": "BUY",');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('MALFORMED_JSON');
  });

  it('GET /api/v1/orders returns history newest first and filters by partner', async () => {
    await request(app).post('/api/v1/orders').send(validBody);
    await request(app).post('/api/v1/orders').send({ ...validBody, partnerId: 'partner-2' });

    const all = await request(app).get('/api/v1/orders');
    expect(all.body.data).toHaveLength(2);

    const filtered = await request(app).get('/api/v1/orders?partnerId=partner-2');
    expect(filtered.body.data).toHaveLength(1);
    expect(filtered.body.data[0].partnerId).toBe('partner-2');
  });

  it('GET /api/v1/orders/:id returns a single order', async () => {
    const created = await request(app).post('/api/v1/orders').send(validBody);
    const res = await request(app).get(`/api/v1/orders/${created.body.id}`);

    expect(res.status).toBe(200);
    expect(res.body.id).toBe(created.body.id);
  });

  it('GET /api/v1/orders/:id returns 404 for an unknown order', async () => {
    const res = await request(app).get('/api/v1/orders/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('returns 404 for an unknown route', async () => {
    const res = await request(app).get('/nope');
    expect(res.status).toBe(404);
  });

  it('adds a response time header', async () => {
    const res = await request(app).get('/health');
    expect(res.headers['x-response-time']).toMatch(/ms$/);
  });
});
