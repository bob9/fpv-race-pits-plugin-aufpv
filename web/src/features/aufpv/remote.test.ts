import { describe, expect, it } from 'vitest';
import { remoteSummary, websiteBadge, type RemoteControlView } from './remote';

const view = (p: Partial<RemoteControlView>): RemoteControlView => ({
  linked: true,
  remoteControl: true,
  marshalRelay: true,
  deckRelay: true,
  website: 'ok',
  lastError: null,
  reportedAt: null,
  status: {},
  commands: [],
  marshal: { website: 'ok', seenAt: null, handled: 0 },
  deck: { website: 'ok', seenAt: null, handled: 0 },
  ...p,
});

describe('race day from the club website', () => {
  it('badges the website link', () => {
    expect(websiteBadge('ok').tone).toBe('success');
    expect(websiteBadge('too-old').label).toBe('Website not ready');
    expect(websiteBadge('offline').tone).toBe('danger');
    expect(websiteBadge(undefined).tone).toBe('neutral');
  });

  it('says what the website can do with this laptop', () => {
    expect(remoteSummary(view({ remoteControl: false }))).toMatch(/Switched off/);
    expect(remoteSummary(view({ website: 'too-old' }))).toMatch(/doesn’t offer race control yet/);
    expect(remoteSummary(view({ website: 'offline', lastError: 'timeout' }))).toMatch(/\(timeout\)/);
    expect(remoteSummary(view({ status: { problem: 'No event is active' } }))).toBe('No event is active');
    expect(remoteSummary(view({ status: { event_name: 'Round 4', current_race: { name: 'Heat 2' } } }))).toBe('The website sees Heat 2 at Round 4 and can run it.');
    expect(remoteSummary(view({ status: { event_name: 'Round 4' } }))).toBe('The website can run Round 4.');
  });
});
