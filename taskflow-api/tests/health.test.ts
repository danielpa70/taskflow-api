import request from 'supertest';
import { app } from '../src/app';

describe('Health Check', () => {
  it('should return 200 with status ok', async () => {
    const response = await request(app).get('/health');
    
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('status', 'ok');
    expect(response.body).toHaveProperty('timestamp');
    expect(new Date(response.body.timestamp)).not.toBeNull();
  });
});
