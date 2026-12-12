import { describe, expect, it } from 'vitest';
import type { Platform, SyncQueueItem } from './api';
import { ago, correctionSummary, displayUrl, matchBadge, parsePaste, platformLine, queueBadge, summarizeQueue } from './lib';

const now = Date.parse('2026-10-21T10:00:00Z');
const at = (s: number) => new Date(now - s * 1000).toISOString();

const platform = (over: Partial<Platform['status']> = {}, enabled = true): Platform => ({
  id: 'aufpv', name: 'AUFPV', kind: 'aufpv', enabled, linked: true,
  account: { displayName: 'Race laptop', clubName: 'Riverside FPV', siteUrl: 'https://riverside.aufpv.org.au' },
  status: { state: 'linked', lastSyncAt: at(2), queueLength: 0, lastError: null, summary: '', ...over },
  capabilities: [], settings: {},
});

const item = (over: Partial<SyncQueueItem>): SyncQueueItem => ({
  id: 'q', kind: 'snapshot', eventId: null, raceId: null, createdAt: at(60), attempts: 0, lastError: null, status: 'pending', sizeBytes: 10, ...over,
});

describe('aufpv helpers', () => {
  it('says how long ago', () => {
    expect(ago(null, now)).toBe('never');
    expect(ago(at(2), now)).toBe('just now');
    expect(ago(at(12), now)).toBe('12 s ago');
    expect(ago(at(240), now)).toBe('4 min ago');
    expect(ago(at(3 * 3600), now)).toBe('3 h ago');
    expect(ago(at(3 * 86400), now)).toBe('3 days ago');
  });
  it('writes the platform status line', () => {
    expect(platformLine(platform(), now)).toBe('Linked · live on riverside.aufpv.org.au · synced just now');
    expect(platformLine(platform({ state: 'offline', queueLength: 3 }), now)).toBe('Offline · 3 updates wait for the connection');
    expect(platformLine(platform({ state: 'syncing', queueLength: 1 }), now)).toBe('Linked · sending 1 update');
    expect(platformLine(platform({}, false), now)).toBe('Linked · publishing paused');
    expect(platformLine(platform({ state: 'unlinked' }), now)).toMatch(/^Not connected/);
    expect(platformLine({ ...platform({ state: 'unlinked' }), websiteAvailable: true }, now)).toMatch(/club website has AUFPV/);
    expect(platformLine({ ...platform({}), websitePushes: true }, now)).toBe('Sent via your club website: this laptop sends nothing to AUFPV for this meeting');
  });
  it('summarises the queue', () => {
    const s = summarizeQueue([
      item({ id: 'a', status: 'pending', nextAttemptAt: at(-30) }),
      item({ id: 'b', status: 'pending', nextAttemptAt: at(-10), lastError: 'offline' }),
      item({ id: 'c', status: 'sent', sentAt: at(100) }),
      item({ id: 'd', status: 'sent', sentAt: at(5) }),
      item({ id: 'e', status: 'failed' }),
    ]);
    expect(s).toMatchObject({ waiting: 2, failed: 1, sent: 2, nextRetryAt: at(-10) });
    expect(s.lastSent?.id).toBe('d');
    expect(queueBadge(item({ lastError: 'x' }))).toEqual({ label: 'Retrying', tone: 'warning' });
    expect(queueBadge(item({ status: 'sent', unchanged: true })).label).toBe('Up to date');
  });
  it("doesn't count video links AUFPV can't take yet as waiting to send", () => {
    const parked = item({ id: 'v', kind: 'watch-links', status: 'pending', nextAttemptAt: at(-60), lastError: 'not yet', waiting: 'aufpv' });
    const s = summarizeQueue([parked, item({ id: 'a', status: 'pending' })]);
    expect(s).toMatchObject({ waiting: 1, failed: 0 });
    expect(s.nextRetryAt).toBeUndefined();
    expect(queueBadge(parked)).toEqual({ label: 'Later', tone: 'neutral' });
  });
  it('describes lap corrections', () => {
    const c = { summary: '', invalidate: ['d1', 'd2'], add: [{ anchorDetectionId: 'x' }] } as unknown as Parameters<typeof correctionSummary>[0];
    expect(correctionSummary(c)).toBe('Remove 2 false crossings and add 1 missed lap');
  });
  // The pilot pages address (pilotPagesUrl, lanAddresses) is LAN sharing: it stayed in the app with LanSharing.
  it('shows an address without its scheme', () => {
    expect(displayUrl('https://x.org/')).toBe('x.org');
  });
  it('checks a pasted round', () => {
    expect(parsePaste('')).toMatchObject({ ok: false });
    expect(parsePaste('nope')).toMatchObject({ ok: false });
    expect(parsePaste('[]')).toMatchObject({ ok: false, error: 'That round has no heats yet.' });
    expect(parsePaste('[{"pilots":[{"name":""}]}]')).toMatchObject({ ok: false, error: 'Heat 1 has no pilots yet.' });
    expect(parsePaste('[{"pilots":[{}]}]')).toMatchObject({ ok: false, error: 'Heat 1 has a seat without a name.' });
    const ok = parsePaste('{"races":[{"externalRaceId":7,"pilots":[{"name":"Nova","externalPilotId":3,"channel":"R1"},{"name":"Hex"}]}]}');
    expect(ok).toEqual({ ok: true, heats: 1, pilots: 2, races: [{ externalRaceId: 7, pilots: [{ name: 'Nova', externalPilotId: 3, channel: 'R1' }, { name: 'Hex' }] }] });
    expect(matchBadge('none').label).toBe('New pilot');
  });
});
