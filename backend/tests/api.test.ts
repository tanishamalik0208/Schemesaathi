import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';

describe('SchemeSaathi API', () => {
  const app = createApp();

  it('reports health', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe('ok');
  });
  it('lists and retrieves schemes', async () => {
    const list = await request(app).get('/api/schemes');
    expect(list.status).toBe(200);
    expect(list.body.data.length).toBeGreaterThanOrEqual(8);
    const detail = await request(app).get('/api/schemes/pm-kisan');
    expect(detail.status).toBe(200);
  });
  it('validates eligibility input', async () => {
    const invalid = await request(app).post('/api/eligibility/evaluate').send({ profile: { age: -1 } });
    expect(invalid.status).toBe(400);
  });
  it('evaluates a valid profile', async () => {
    const response = await request(app).post('/api/eligibility/evaluate').send({ profile: { age: 20, state: 'Delhi', occupation: 'student' } });
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.data)).toBe(true);
  });
  it('compares between two and three schemes', async () => {
    const response = await request(app).post('/api/schemes/compare').send({ ids: ['pm-kisan', 'nsp'] });
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(2);
  });
});
