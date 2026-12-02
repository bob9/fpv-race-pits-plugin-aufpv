import { waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { setBridge } from '@/bridge/bridge';
import { FakeHost } from '@/test/host';
import { api, ApiError, isPluginRoute } from '.';

function host(routes: ConstructorParameters<typeof FakeHost>[0]) {
  const h = new FakeHost(routes);
  setBridge(h.bridge);
  return h;
}

describe('who answers a path', () => {
  it('sends AUFPV’s own routes to the plugin and the rest to the app', () => {
    for (const p of [
      '/platforms/aufpv',
      '/platforms/aufpv/queue?limit=50',
      '/platforms/aufpv/clubs/riverside/activate',
      '/events/e1/platform-links',
      '/events/e1/platform-links/club-event',
      '/events/e1/meeting-sync/apply',
      '/events/e1/send-to-site/aufpv?club=x',
      '/events/e1/imports/aufpv-pilot-pack',
      '/events/e1/imports/aufpv-pilot-pack/fetch',
      '/events/e1/imports/paste-round',
      '/brackets/b1/aufpv',
    ])
      expect(isPluginRoute(p), p).toBe(true);
    for (const p of ['/events', '/events/e1', '/events/e1/activate', '/imports/x/commit', '/account', '/clubsite/events', '/platforms', '/elrs/cloud/sync'])
      expect(isPluginRoute(p), p).toBe(false);
  });
});

describe('the api client over the bridge', () => {
  it('unwraps the http action’s reply, and remembers its ETag for If-Match', async () => {
    const h = host({
      'GET /platforms/aufpv': () => ({ body: { linked: true }, headers: { ETag: '"v3"', 'Content-Type': 'application/json' } }),
      'PATCH /platforms/aufpv': () => ({ body: { linked: true, enabled: false } }),
    });
    await expect(api.get('/platforms/aufpv')).resolves.toEqual({ linked: true });
    await api.patch('/platforms/aufpv', { enabled: false }, { ifMatch: true, idempotencyKey: 'k1' });
    expect(h.calls[1]).toMatchObject({ key: 'PATCH /platforms/aufpv', via: 'http', body: { enabled: false }, headers: { 'If-Match': '"v3"', 'Idempotency-Key': 'k1' } });
  });

  it('turns a route’s problem into an ApiError with its words', async () => {
    host({ 'POST /platforms/aufpv/push': () => ({ status: 502, body: { type: 'about:blank', title: 'AUFPV unreachable', status: 502, code: 'platform-unreachable', detail: 'Couldn’t reach AUFPV.' } }) });
    const e = await api.post('/platforms/aufpv/push').catch((x: unknown) => x);
    expect(ApiError.is(e)).toBe(true);
    expect((e as ApiError).status).toBe(502);
    expect((e as ApiError).userMessage).toBe('Couldn’t reach AUFPV.');
  });

  it('says so when the plugin itself failed (no route answer)', async () => {
    const h = host({});
    h.bridge.action = () => Promise.reject(new Error('plugin stopped'));
    const e = await api.get('/platforms/aufpv').catch((x: unknown) => x);
    expect((e as ApiError).code).toBe('plugin-error');
  });

  it('calls the app’s API with the query, and keeps its errors', async () => {
    const h = host({ 'GET /events': () => ({ body: { items: [] } }), 'POST /events/e1/activate': () => ({ status: 403, body: { title: 'Not allowed', status: 403, code: 'insufficient-scope' } }) });
    await api.get('/events', { query: { limit: 100, sort: '-start' } });
    expect(h.calls[0]).toMatchObject({ via: 'api', path: '/events?limit=100&sort=-start' });
    const e = await api.post('/events/e1/activate').catch((x: unknown) => x);
    expect((e as ApiError).code).toBe('insufficient-scope');
  });

  it('sends a file to the plugin as base64 (the bridge carries JSON only)', async () => {
    let got: unknown;
    host({ 'POST /events/e1/imports/aufpv-pilot-pack': (init) => ((got = init.file), { status: 201, body: { id: 'imp1', status: 'preview' } }) });
    const form = new FormData();
    form.append('file', new File([new Uint8Array([80, 75, 3, 4])], 'pack.zip', { type: 'application/zip' }));
    await api.post('/events/e1/imports/aufpv-pilot-pack', form);
    expect(got).toEqual({ base64: 'UEsDBA==', contentType: 'application/zip', fileName: 'pack.zip' });
  });

  it('keeps a pasted round’s preview with the plugin: its commit goes there too', async () => {
    const h = host({
      'POST /events/e1/imports/paste-round': () => ({ status: 201, body: { id: 'paste-7', status: 'preview' } }),
      'POST /imports/paste-7/commit': () => ({ body: { id: 'paste-7', status: 'committed' } }),
      'POST /imports/core-1/commit': () => ({ body: { id: 'core-1', status: 'committed' } }),
    });
    await api.post('/events/e1/imports/paste-round', { races: [] });
    await api.post('/imports/paste-7/commit', {});
    await api.post('/imports/core-1/commit', {});
    await waitFor(() => expect(h.calls.map((c) => `${c.via} ${c.key}`)).toEqual(['http POST /events/e1/imports/paste-round', 'http POST /imports/paste-7/commit', 'api POST /imports/core-1/commit']));
  });
});
