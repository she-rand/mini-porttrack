const request = require('supertest');
const app = require('../app');

describe('Mini PortTrack API', () => {
  test('GET /health should return healthy status', async () => {
    const response = await request(app)
      .get('/health')
      .expect(200);
    
    expect(response.body.status).toBe('healthy');
  });

  test('GET /api/ships should return array of ships', async () => {
    const response = await request(app)
      .get('/api/ships')
      .expect(200);
    
    expect(Array.isArray(response.body)).toBe(true);
  });

  test('POST /api/ships should create new ship', async () => {
    const newShip = {
      name: 'Test Ship',
      type: 'Cargo',
      status: 'Docked',
      berth: 'A1'
    };

    const response = await request(app)
      .post('/api/ships')
      .send(newShip)
      .expect(201);
    
    expect(response.body.name).toBe(newShip.name);
  });
});
