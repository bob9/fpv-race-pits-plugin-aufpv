import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderPage, type FakeHost, type Routes } from '@/test/host';
import { MeetingSync } from './MeetingSync.tsx';
import { changesLabel, filterMeetings, meetingLabel, meetingWhen, needsMeetingChoice, pickMeeting, type MeetingSetupList, type MeetingSyncState } from './meetingSync';

const platform = {
  id: 'aufpv',
  name: 'AUFPV',
  kind: 'aufpv',
  enabled: true,
  linked: true,
  account: null,
  status: { state: 'linked', summary: 'Linked' },
  capabilities: [],
  settings: {},
};
const ev = { id: 'e1', name: 'Club Night · Round 3', active: true };

const list: MeetingSetupList = {
  meetings: [
    { remoteEventId: 41, name: 'Club Night · Round 3', date: '2026-11-07', version: 1, entrants: 9, rounds: 3, current: true, eventId: null },
    { remoteEventId: 77, name: 'Saturday Night Series R4', version: 2, entrants: 12, rounds: 4, eventId: null },
  ],
  suggested: 41,
  activeEventId: null,
  activeRemoteEventId: null,
};

const ready = {
  pilots: 9,
  timeTrialRounds: 5,
  rounds: 6,
  heats: 8,
  firstRaceId: 'r1',
  firstRace: 'Open time trials 1 · Heat 1',
  summary: 'Ready to race: 9 pilots · 5 time-trial rounds · 1 other round · 8 heats',
};

const synced: MeetingSyncState = {
  eventId: 'e1',
  remoteEventId: 41,
  remoteName: 'Club Night · Round 3',
  version: 1,
  appliedAt: '2026-11-07T08:00:00Z',
  checkedAt: null,
  incoming: null,
  pendingChanges: [],
  conflict: null,
  lastError: null,
  ready,
};

// The app's events (GET /events, the app's own API) and AUFPV's link (the plugin's /platforms/aufpv).
let host: FakeHost;
function show(routes: Routes) {
  host = renderPage(<MeetingSync />, {
    routes: { 'GET /platforms/aufpv': () => ({ body: platform }), 'GET /events': () => ({ body: { items: [ev], nextCursor: null } }), ...routes },
  }).host;
  return host;
}

describe('meeting sync helpers', () => {
  it('preselects the synced, then the current, then the only meeting', () => {
    expect(pickMeeting(list, null)?.remoteEventId).toBe(41);
    expect(pickMeeting({ ...list, suggested: null }, null)?.remoteEventId).toBe(41);
    expect(pickMeeting({ ...list, suggested: null, meetings: [list.meetings[1]!] }, null)?.remoteEventId).toBe(77);
    expect(pickMeeting(list, 77)?.remoteEventId).toBe(77);
    expect(meetingLabel(list.meetings[0]!)).toBe('Club Night · Round 3 (current)');
    expect(changesLabel(1)).toBe('1 change from AUFPV');
    expect(changesLabel(3)).toBe('3 changes from AUFPV');
  });
  it('asks when the open event belongs to another meeting', () => {
    const l = { ...list, activeRemoteEventId: 41, activeEventName: 'Club Night', activeRemoteName: 'Club Night · Round 3' };
    expect(needsMeetingChoice(l, l.meetings[1])).toBe(true);
    expect(needsMeetingChoice(l, l.meetings[0])).toBe(false);
    expect(needsMeetingChoice(list, list.meetings[1])).toBe(false);
  });
});

describe('event picker', () => {
  const ms = [
    { remoteEventId: 1, name: 'Spring Cup · Round 2', date: '2026-11-14', version: 1, eventId: null, club: 'Riverside FPV', venue: 'Riverside oval' },
    { remoteEventId: 2, name: 'Winter Series · Round 4', date: '2026-07-01', version: 1, eventId: 'e9', eventName: 'Winter R4' },
    { remoteEventId: 3, name: 'Twilight Practice', date: '2026-11-11', endDate: '2026-11-12', version: 1, eventId: null },
    { remoteEventId: 4, name: 'Old one', date: '2026-01-01', version: 1, eventId: null, current: true },
  ];
  const today = '2026-11-11';
  const ids = (q: Parameters<typeof filterMeetings>[1]) => filterMeetings(ms, { today, ...q }).map((m) => m.remoteEventId);
  it('groups by time and links', () => {
    expect(meetingWhen(ms[2]!, today)).toBe('today');
    expect(ids({})).toEqual([3, 1, 4]);
    expect(ids({ filter: 'past' })).toEqual([2, 4]);
    expect(ids({ filter: 'synced' })).toEqual([2]);
    expect(ids({ filter: 'all' })).toEqual([3, 1, 2, 4]);
  });
  it('searches name, club and venue and keeps to the dates', () => {
    expect(ids({ search: 'riverside', filter: 'all' })).toEqual([1]);
    expect(ids({ search: 'winter round', filter: 'all' })).toEqual([2]);
    expect(ids({ from: '2026-11-12', filter: 'all' })).toEqual([3, 1]);
    expect(ids({ to: '2026-08-01', filter: 'all' })).toEqual([2, 4]);
  });
});

describe('MeetingSync', () => {
  it('syncs the current meeting in one press and says it is ready to race', async () => {
    const user = userEvent.setup();
    show({
      'GET /events/e1/meeting-sync': () => ({ status: 404, body: { status: 404, code: 'not-found', title: 'Not found' } }),
      'GET /platforms/aufpv/meeting-setups': () => ({ body: list }),
      'POST /platforms/aufpv/meeting-setups/41/preview': () => ({
        body: {
          remoteEventId: 41,
          name: 'Club Night · Round 3',
          version: 1,
          eventId: null,
          eventName: 'Club Night · Round 3',
          classes: [{ name: 'Open Class', action: 'create' }],
          pilots: [{ callsign: 'Nova', class: 'Open Class', match: 'callsign', pilotName: 'Nova', video: 'Analog', channel: 'R1', band: 'Raceband', frequencyMHz: 5658 }],
          rounds: [
            { name: 'Open time trials', stage: 'time_trial', summary: 'Time trial ×3 · 2:00 window', creates: 3, heats: 'drawn from the entrants here' },
            {
              name: 'Spec time trials',
              stage: 'time_trial',
              summary: 'Time trial ×2',
              creates: 2,
              heats: '1 pre-seeded heat',
              heatList: [{ name: 'Heat 1', seats: [{ pilot: 'Comet', channel: 'R1', frequencyMHz: 5658 }] }],
            },
          ],
          counts: { pilots: 10, scratched: 1, byCallsign: 1, new: 9, rounds: 6 },
        },
      }),
      'POST /platforms/aufpv/meeting-setups/41/apply': () => ({ body: synced }),
    });
    expect(await screen.findByText('Club Night · Round 3 (current)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Choose another meeting' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Preview' }));
    const pv = await screen.findByLabelText('What the sync does');
    expect(within(pv).getByText('9 pilots')).toBeInTheDocument();
    expect(within(pv).getByText('9 new pilots')).toBeInTheDocument();
    expect(within(pv).getByText(/3 rounds · drawn from the entrants here/)).toBeInTheDocument();
    expect(within(pv).getByText('Analog')).toBeInTheDocument();
    expect(within(pv).getByText(/Raceband · 5658 MHz/)).toBeInTheDocument();
    expect(within(within(pv).getByLabelText('Spec time trials heats')).getByText('Comet')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Sync' }));
    expect(await screen.findByText(ready.summary)).toBeInTheDocument();
    expect(screen.getByText(/next up: Open time trials 1 · Heat 1/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Go to race day/ })).toHaveAttribute('href', '/');
    expect(host.keys).toContain('POST /platforms/aufpv/meeting-setups/41/apply');
    // AUFPV's routes went to the plugin (its `http` action); the event list to the app.
    expect(host.calls.find((c) => c.key === 'POST /platforms/aufpv/meeting-setups/41/apply')?.via).toBe('http');
    expect(host.calls.find((c) => c.key === 'GET /events')?.via).toBe('api');
  });

  it('offers another meeting from the list', async () => {
    const user = userEvent.setup();
    show({
      'GET /events/e1/meeting-sync': () => ({ status: 404, body: { status: 404, code: 'not-found', title: 'Not found' } }),
      'GET /platforms/aufpv/meeting-setups': () => ({
        body: { ...list, activeEventId: 'e1', activeEventName: 'Club Night', activeRemoteEventId: 41, activeRemoteName: 'Club Night · Round 3' },
      }),
    });
    await user.click(await screen.findByRole('button', { name: 'Choose another meeting' }));
    await user.click(screen.getByRole('radio', { name: /Saturday Night Series R4/ }));
    expect(await screen.findByRole('note')).toHaveTextContent('two meetings are never mixed');
    expect(screen.getByRole('button', { name: 'Sync “Saturday Night Series R4” as a new event' })).toBeInTheDocument();
  });

  it('reviews and applies changes from AUFPV, and settles a clash', async () => {
    const user = userEvent.setup();
    let applied = false;
    let kept = '';
    show({
      'GET /events/e1/meeting-sync': () => ({
        body: {
          ...synced,
          incoming: {
            version: 3,
            updatedBy: 'Race Director (website)',
            changes: [
              { op: 'add_entrant', key: 'u50', description: 'New entry: Comet Jr (Open Class)' },
              {
                op: 'update_round',
                key: 'p2',
                description: 'Open time trials changed',
                skipped: true,
                reason: 'Open time trials 1 has races on the line or run.',
              },
            ],
          },
          pendingChanges: [{ op: 'scratch_entrant', key: 'u34', description: 'Mako scratched' }],
          conflict: { message: 'AUFPV changed Vortex’s entry too (Race Director (website)). Choose whose version to keep.', items: ['Vortex’s entry'] },
        },
      }),
      'POST /events/e1/meeting-sync/apply': (init) => {
        applied = JSON.parse(String(init.body)).version === 3;
        return { body: synced };
      },
      'POST /events/e1/meeting-sync/resolve': (init) => {
        kept = JSON.parse(String(init.body)).keep;
        return { body: synced };
      },
    });
    expect(await screen.findByText('2 changes from AUFPV')).toBeInTheDocument();
    expect(screen.getByText(/1 change from the field/)).toBeInTheDocument();
    expect(screen.getByText(/AUFPV changed Vortex’s entry too/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Review & apply' }));
    expect(screen.getByText('Stays as it is')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Apply changes' }));
    await waitFor(() => expect(applied).toBe(true));
    await user.click(screen.getByRole('button', { name: 'Keep mine' }));
    await waitFor(() => expect(kept).toBe('mine'));
  });

  it('asks to sign in first', async () => {
    show({ 'GET /platforms/aufpv': () => ({ body: { ...platform, linked: false } }) });
    expect(await screen.findByText('Connect AUFPV first')).toBeInTheDocument();
  });
});
