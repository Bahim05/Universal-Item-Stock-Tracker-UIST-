import { describe, expect, it } from 'vitest';
import { createApp } from './app';

describe('GET /health', () => {
  it('membalas status ok', async () => {
    const app = createApp({ webOrigin: 'http://localhost:5173' });

    const res = await app.request('/health');

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok', app: 'UIST' });
  });
});
