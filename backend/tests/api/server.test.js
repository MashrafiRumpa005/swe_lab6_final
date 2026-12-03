import { describe, expect, test } from '@jest/globals';
import request from 'supertest';
import { app } from '../../server.js';

describe('backend API', () => {
  test('reports service health', async () => {
    const response = await request(app).get('/api/status');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      status: 'ok',
      service: 'resolve-x-backend-prisma',
    });
  });

  test('rejects signup when required fields are missing', async () => {
    const response = await request(app).post('/api/auth/signup').send({
      email: 'student@example.edu',
    });

    expect(response.status).toBe(400);
    expect(response.body.error).toMatch(/required/i);
  });

  test('requires authentication before creating an issue', async () => {
    const response = await request(app)
      .post('/api/issues')
      .send({ title: 'Broken light' });

    expect(response.status).toBe(401);
    expect(response.body.error).toMatch(/authentication/i);
  });
});
