import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { app } from '../../../infra/http/app';
import { resetAndSeedDatabase } from './seed';

describe('E2E - Auth', () => {
  let fakeUser;

  beforeAll(async () => {
    const seed = await resetAndSeedDatabase();
    fakeUser = seed.fakeUser;
  });

  it('deve fazer login com usuário seed', async () => {
    const response = await request(app.server).post('/sessions').send({
      email: fakeUser.email,
      password: 'senha123', // senha fake do seed
    });
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('access_token');
  });
});
