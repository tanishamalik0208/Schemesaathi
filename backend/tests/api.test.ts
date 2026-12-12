import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { JsonSchemeRepository } from '../src/repositories/jsonSchemeRepository.js';
import type { SchemeRepository } from '../src/repositories/schemeRepository.js';
import type { Scheme } from '../src/types/scheme.js';

function makeScheme(id: string, name: string, category: string, state = 'Delhi'): Scheme {
  return {
    id,
    name,
    department: 'Test department',
    category,
    description: `${name} information for API tests`,
    benefits: [],
    eligibility: {
      type: 'AND',
      label: 'Test conditions',
      conditions: [
        { type: 'age', min: 18, label: 'Adult applicant' },
        { type: 'state', states: [state], label: 'State coverage' },
      ],
    },
    eligibilitySummary: [],
    documents: [],
    applicationProcess: [],
    applicationUrl: null,
    informationSources: [],
    verification: { status: 'needs_review', lastCheckedAt: '2026-01-01', sources: [] },
    status: 'Active',
    lastCheckedAt: '2026-01-01',
    disclaimer: 'Test fixture only.',
  };
}

describe('SchemeSaathi API', () => {
  const schemes = [
    makeScheme('scheme-one', 'Student Scholarship', 'Education'),
    makeScheme('scheme-two', 'Farmer Support', 'Agriculture', 'Punjab'),
    makeScheme('scheme-three', 'Health Support', 'Health'),
  ];
  const app = createApp(new JsonSchemeRepository(schemes));

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns the documented health response', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ success: true, message: 'SchemeSaathi backend is running' });
  });

  it('lists schemes and filters by search, category, and state', async () => {
    const all = await request(app).get('/api/schemes');
    expect(all.status).toBe(200);
    expect(all.body.data).toHaveLength(3);

    const search = await request(app).get('/api/schemes?search=SCHOLARSHIP');
    expect(search.body.data.map((scheme: Scheme) => scheme.id)).toEqual(['scheme-one']);

    const category = await request(app).get('/api/schemes?category=Health');
    expect(category.body.data.map((scheme: Scheme) => scheme.id)).toEqual(['scheme-three']);

    const status = await request(app).get('/api/schemes?status=needs_review');
    expect(status.body.data).toHaveLength(3);

    const state = await request(app).get('/api/schemes?state=Punjab');
    expect(state.body.data.map((scheme: Scheme) => scheme.id)).toEqual(['scheme-two']);

    const legacyLocation = await request(app).get('/api/schemes?location=Delhi');
    expect(legacyLocation.body.data.map((scheme: Scheme) => scheme.id)).toEqual(['scheme-one', 'scheme-three']);

    const allStates = await request(app).get('/api/schemes?state=All');
    expect(allStates.body.data).toHaveLength(3);
  });

  it('lists repository categories', async () => {
    const response = await request(app).get('/api/schemes/categories');
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual(['All', 'Education', 'Agriculture', 'Health']);
  });

  it('paginates results and reports pagination metadata', async () => {
    const response = await request(app).get('/api/schemes?page=2&limit=1');
    expect(response.status).toBe(200);
    expect(response.body.data.map((scheme: Scheme) => scheme.id)).toEqual(['scheme-two']);
    expect(response.body.meta.pagination).toEqual({ page: 2, limit: 1, total: 3, totalPages: 3 });
  });

  it('returns an empty result for unmatched filters and rejects invalid query values', async () => {
    const empty = await request(app).get('/api/schemes?category=No-Such-Category');
    expect(empty.status).toBe(200);
    expect(empty.body.data).toEqual([]);

    const invalid = await request(app).get('/api/schemes?page=0');
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe('VALIDATION_ERROR');
    expect(Array.isArray(invalid.body.error.details)).toBe(true);
  });

  it('returns an existing scheme and consistent not-found and invalid-ID errors', async () => {
    const detail = await request(app).get('/api/schemes/scheme-one');
    expect(detail.status).toBe(200);
    expect(detail.body.data.id).toBe('scheme-one');

    const missing = await request(app).get('/api/schemes/missing');
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('NOT_FOUND');

    const invalid = await request(app).get('/api/schemes/invalid%20id');
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('validates eligibility profiles and returns the existing engine result', async () => {
    const invalid = await request(app).post('/api/eligibility/evaluate').send({ profile: { age: -1 } });
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe('VALIDATION_ERROR');

    const valid = await request(app).post('/api/eligibility/evaluate')
      .send({ schemeId: 'scheme-one', profile: { age: 20, state: 'Delhi' } });
    expect(valid.status).toBe(200);
    expect(valid.body.data.scheme).toMatchObject({ id: 'scheme-one', name: 'Student Scholarship', category: 'Education' });
    expect(valid.body.data.result.overall).toBe('MATCH');
    expect(valid.body.data.result.conditions).toHaveLength(2);
  });

  it('reports missing profile information as UNKNOWN and returns scheme-not-found errors', async () => {
    const missing = await request(app).post('/api/eligibility/evaluate')
      .send({ schemeId: 'scheme-one', profile: {} });
    expect(missing.status).toBe(200);
    expect(missing.body.data.result.overall).toBe('UNKNOWN');
    expect(missing.body.data.result.missingFields).toEqual(expect.arrayContaining(['age', 'state']));

    const unknownScheme = await request(app).post('/api/eligibility/evaluate')
      .send({ schemeId: 'missing', profile: {} });
    expect(unknownScheme.status).toBe(404);
    expect(unknownScheme.body.error.code).toBe('NOT_FOUND');
  });

  it('evaluates only non-demo schemes when no scheme ID is selected', async () => {
    const demoOnlyApp = createApp(new JsonSchemeRepository([
      { ...schemes[0], verification: { ...schemes[0].verification, status: 'demo' } },
    ]));
    const response = await request(demoOnlyApp).post('/api/eligibility/evaluate').send({ profile: {} });
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
  });

  it('compares two or three distinct schemes and rejects invalid comparisons', async () => {
    const two = await request(app).post('/api/schemes/compare').send({ ids: ['scheme-one', 'scheme-two'] });
    expect(two.status).toBe(200);
    expect(two.body.data.map((scheme: Scheme) => scheme.id)).toEqual(['scheme-one', 'scheme-two']);

    const three = await request(app).post('/api/schemes/compare')
      .send({ schemeIds: ['scheme-one', 'scheme-two', 'scheme-three'] });
    expect(three.status).toBe(200);
    expect(three.body.data).toHaveLength(3);

    const duplicate = await request(app).post('/api/schemes/compare').send({ ids: ['scheme-one', 'scheme-one'] });
    expect(duplicate.status).toBe(400);
    expect(duplicate.body.error.code).toBe('VALIDATION_ERROR');

    const invalidCount = await request(app).post('/api/schemes/compare').send({ ids: ['scheme-one'] });
    expect(invalidCount.status).toBe(400);

    const missing = await request(app).post('/api/schemes/compare').send({ ids: ['scheme-one', 'missing'] });
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('NOT_FOUND');
  });

  it('keeps listing and eligibility functional with an empty repository', async () => {
    const emptyApp = createApp(new JsonSchemeRepository([]));
    const schemesResponse = await request(emptyApp).get('/api/schemes');
    expect(schemesResponse.status).toBe(200);
    expect(schemesResponse.body.data).toEqual([]);

    const eligibilityResponse = await request(emptyApp).post('/api/eligibility/evaluate').send({ profile: {} });
    expect(eligibilityResponse.status).toBe(200);
    expect(eligibilityResponse.body.data).toEqual([]);
  });

  it('returns structured errors for malformed JSON and unexpected errors', async () => {
    const malformed = await request(app).post('/api/schemes/compare')
      .set('Content-Type', 'application/json')
      .send('{');
    expect(malformed.status).toBe(400);
    expect(malformed.body.error.code).toBe('INVALID_JSON');

    const failure: SchemeRepository = {
      getAll: () => { throw new Error('test failure'); },
      findById: () => undefined,
      searchAndFilter: () => { throw new Error('test failure'); },
      findByIds: () => [],
    };
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const failed = await request(createApp(failure)).get('/api/schemes');
    expect(failed.status).toBe(500);
    expect(failed.body.error.code).toBe('INTERNAL_ERROR');
  });
});
