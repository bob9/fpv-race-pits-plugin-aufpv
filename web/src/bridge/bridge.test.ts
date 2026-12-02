import { describe, expect, it, vi } from 'vitest';
import { Bridge, topicMatches } from './bridge';

/** A bridge whose host is a list of what the page posted; the test answers by hand. */
function wired() {
  const sent: Record<string, unknown>[] = [];
  const b = new Bridge({ postMessage: (m) => sent.push(m as Record<string, unknown>) }, null, null);
  return { b, sent, last: () => sent[sent.length - 1]! };
}

describe('the panel bridge (protocol 1.2 §7)', () => {
  it('asks for init once and normalises what the app sends', async () => {
    const { b, sent } = wired();
    const p1 = b.ready();
    const p2 = b.ready();
    expect(sent).toEqual([{ type: 'fpvracepits:ready' }]);
    b.receive({ type: 'fpvracepits:init', pluginId: 'au.org.aufpv.platform', panelId: 'website', theme: { '--accent': '#f60' }, tokens: {}, mode: 'dark', locale: 'de', context: { eventId: 'e1' }, route: { path: '/settings/website', query: '', hash: '#meeting-sync' }, user: { role: 'director' } });
    const init = await p1;
    expect(await p2).toBe(init);
    expect(init).toMatchObject({ locale: 'de', mode: 'dark', context: { eventId: 'e1' }, route: { hash: '#meeting-sync' }, user: { role: 'director' } });
  });

  it('runs an action and carries its result or its error', async () => {
    const { b, last } = wired();
    const ok = b.action('http', { method: 'GET', path: '/platforms/aufpv' });
    expect(last()).toMatchObject({ type: 'fpvracepits:action', action: 'http', params: { method: 'GET', path: '/platforms/aufpv' } });
    b.receive({ type: 'fpvracepits:action-result', requestId: last().requestId, ok: true, result: { status: 200, body: { linked: true } } });
    await expect(ok).resolves.toEqual({ status: 200, body: { linked: true } });
    const bad = b.action('elrs-sync');
    b.receive({ type: 'fpvracepits:action-result', requestId: last().requestId, ok: false, error: 'AUFPV unreachable' });
    await expect(bad).rejects.toThrow('AUFPV unreachable');
  });

  it('calls the app’s API and asks the app to confirm', async () => {
    const { b, last } = wired();
    const r = b.api('POST', '/events/e1/activate', { x: 1 });
    expect(last()).toMatchObject({ type: 'fpvracepits:api', method: 'POST', path: '/events/e1/activate', body: { x: 1 } });
    b.receive({ type: 'fpvracepits:api-result', requestId: last().requestId, ok: false, status: 403, error: { title: 'Not allowed', status: 403 } });
    await expect(r).resolves.toMatchObject({ ok: false, status: 403 });
    const c = b.confirm({ title: 'Unlink from AUFPV?', destructive: true });
    expect(last()).toMatchObject({ type: 'fpvracepits:confirm', title: 'Unlink from AUFPV?', destructive: true });
    b.receive({ type: 'fpvracepits:confirm-result', requestId: last().requestId, ok: true });
    await expect(c).resolves.toBe(true);
  });

  it('subscribes to public topics as one list, and hears the plugin’s own without asking', () => {
    const { b, sent } = wired();
    const own = vi.fn();
    const pub = vi.fn();
    b.subscribe(['plugin.au.org.aufpv.platform.sync.status'], own);
    expect(sent).toEqual([]); // the app always forwards the plugin's own topics
    const off = b.subscribe(['bracket.*', 'settings.changed'], pub);
    expect(sent.at(-1)).toEqual({ type: 'fpvracepits:subscribe', topics: ['bracket.*', 'settings.changed'] });
    b.receive({ type: 'fpvracepits:event', topic: 'bracket.updated', data: { id: 'b1' }, seq: 3 });
    b.receive({ type: 'fpvracepits:event', topic: 'plugin.au.org.aufpv.platform.sync.status', data: {}, seq: 4 });
    expect(pub).toHaveBeenCalledWith({ topic: 'bracket.updated', data: { id: 'b1' }, seq: 3 });
    expect(own).toHaveBeenCalledTimes(1);
    off();
    expect(sent.at(-1)).toEqual({ type: 'fpvracepits:subscribe', topics: [] });
  });

  it('tells the app what to do: navigate, toast, close, copy, resize', () => {
    const { b, sent } = wired();
    b.navigate('/settings/website#meeting-sync');
    b.toast({ title: 'Sent', tone: 'success' });
    b.close({ sent: true });
    b.close();
    b.copy('ddi_x');
    b.resize(412.2);
    expect(sent).toEqual([
      { type: 'fpvracepits:navigate', to: '/settings/website#meeting-sync' },
      { type: 'fpvracepits:toast', title: 'Sent', tone: 'success' },
      { type: 'fpvracepits:close', result: { sent: true } },
      { type: 'fpvracepits:close' },
      { type: 'fpvracepits:copy', text: 'ddi_x' },
      { type: 'fpvracepits:resize', height: 413 },
    ]);
  });

  it('takes the app’s context changes and tells the app which event is current', async () => {
    const { b, last } = wired();
    const p = b.ready();
    b.receive({ type: 'fpvracepits:init', pluginId: 'x', panelId: 'p', theme: {}, tokens: {}, mode: 'light', locale: 'en', context: { eventId: 'e1', localIds: ['e1'] }, route: { path: '/', query: '', hash: '' }, user: { role: 'director' } });
    await p;
    const seen: unknown[] = [];
    const off = b.onContext((i) => seen.push(i.context));
    b.receive({ type: 'fpvracepits:context', context: { currentEventId: 'e2' } });
    expect(seen).toEqual([{ eventId: 'e1', localIds: ['e1'], currentEventId: 'e2' }]);
    expect(b.init?.context).toMatchObject({ currentEventId: 'e2' });
    off();
    b.receive({ type: 'fpvracepits:context', context: { currentEventId: 'e3' } });
    expect(seen).toHaveLength(1);
    b.setCurrentEvent('e9');
    expect(last()).toEqual({ type: 'fpvracepits:current-event', eventId: 'e9' });
  });

  it('ignores messages from anyone but the app', () => {
    const host = { postMessage: vi.fn() };
    const target = new EventTarget();
    const b = new Bridge(host, host, target as unknown as Window);
    const p = b.ready();
    target.dispatchEvent(Object.assign(new Event('message'), { data: { type: 'fpvracepits:init', locale: 'fr' }, source: {} }));
    expect(b.init).toBeNull();
    target.dispatchEvent(Object.assign(new Event('message'), { data: { type: 'fpvracepits:init', locale: 'fr' }, source: host }));
    return expect(p).resolves.toMatchObject({ locale: 'fr' });
  });

  it('matches topic patterns like the app', () => {
    expect(topicMatches('race.*', 'race.lap')).toBe(true);
    expect(topicMatches('race.*', 'racer.lap')).toBe(false);
    expect(topicMatches('sync.status', 'sync.status')).toBe(true);
  });
});
