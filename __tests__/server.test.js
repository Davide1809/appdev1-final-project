process.env.SESSION_SECRET ||= 'test-session-secret';

const request = require('supertest');
const app = require('../server');

describe('Server routes', () => {
  test('GET /health reports that the API is running', async () => {
    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('running');
  });
});
