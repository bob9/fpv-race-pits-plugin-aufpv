import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderPage, type Routes } from '@/test/host';
import { ClubEventPilotsDialog } from './clubEventPilots';
import { ClubEventsPanel } from './clubEvents';
import { ImportPackDialog } from './importPack';
import { SendToPanel } from './sendTo';
import { WebsitePanel } from './website';

const account = { displayName: 'Race laptop', clubName: 'Riverside FPV', siteUrl: 'https://riverside.aufpv.org.au' };
const platform = {
  id: 'aufpv',
  name: 'AUFPV',
  kind: 'plugin',
  enabled: true,
  linked: true,
  account,
  clubs: 1,
  status: { state: 'linked', lastSyncAt: null, queueLength: 0, lastError: null, summary: 'Linked' },
  capabilities: [],
  settings: { autoPush: true },
};
const ev = { id: 'e1', name: 'Club Night · Round 3', active: true };
const correction = {
  id: 7,
  platformId: 'aufpv',
  raceId: 'r1',
  pilotId: 'p1',
  pilot: 'Nova',
  race: 'Heat 2',
  invalidate: ['d1'],
  add: [],
  status: 'pending',
  receivedAt: new Date().toISOString(),
  detail: null,
};

/** What the Website & sharing cards read when this laptop is linked to one club. */
function linkedRoutes(extra: Routes = {}): Routes {
  return {
    'GET /events': () => ({ body: { items: [ev], nextCursor: null } }),
    'GET /account': () => ({ body: { choice: 'signed-in', showWelcome: false, signedIn: true, summary: '', laptopName: 'Race laptop', sites: [] } }),
    'GET /platforms/aufpv': () => ({ body: platform }),
    'GET /platforms/aufpv/clubs': () => ({ body: { clubs: [{ id: 'riverside', clubName: 'Riverside FPV', siteUrl: 'https://riverside.aufpv.org.au', live: true, via: 'laptop' }] } }),
    'GET /platforms/aufpv/queue': () => ({ body: { items: [] } }),
    'GET /platforms/aufpv/remote-events': () => ({ body: [] }),
    'GET /events/e1/platform-links': () => ({ body: [] }),
    'GET /platforms/aufpv/meeting-setups': () => ({ body: { meetings: [], suggested: null, activeEventId: null, activeRemoteEventId: null } }),
    'GET /events/e1/meeting-sync': () => ({ status: 404, body: { title: 'Not found', status: 404 } }),
    'GET /platforms/aufpv/remote-control': () => ({
      body: {
        linked: true,
        remoteControl: true,
        marshalRelay: false,
        deckRelay: false,
        website: 'ok',
        lastError: null,
        reportedAt: null,
        status: { event_name: 'Club Night' },
        commands: [],
        marshal: { website: 'ok', seenAt: null, handled: 0 },
        deck: { website: 'ok', seenAt: null, handled: 0 },
      },
    }),
    'GET /platforms/aufpv/lap-corrections': () => ({ body: [correction] }),
    ...extra,
  };
}

describe('Website & sharing panel (settings.website.sections)', () => {
  it('draws AUFPV’s cards in the app’s look, asks for its height and opens the deep-linked card', async () => {
    const scrolled = vi.fn();
    HTMLElement.prototype.scrollIntoView = scrolled;
    const { host } = renderPage(<WebsitePanel />, { mode: 'panel', routes: linkedRoutes(), init: { route: { path: '/settings/website', query: '', hash: '#meeting-sync' } } });
    expect(await screen.findByRole('heading', { name: 'Publish online' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Your AUFPV clubs' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Sync meeting from AUFPV' })).toBeInTheDocument();
    expect(await screen.findByText('Riverside FPV')).toBeInTheDocument();
    // The app's theme on this page: its tokens as CSS variables, light or dark like the app.
    expect(document.documentElement.style.getPropertyValue('--accent')).toBe('#ff6600');
    expect(document.documentElement.dataset.theme).toBe('dark');
    // An inline panel says how tall it is.
    expect(host.resizes.length).toBeGreaterThan(0);
    // ⌘K "Sync meeting from AUFPV" lands on /settings/website#meeting-sync: the card scrolls into view.
    await waitFor(() => expect(scrolled).toHaveBeenCalled());
    expect(scrolled.mock.contexts.some((el) => (el as HTMLElement).id === 'meeting-sync')).toBe(true);
  });

  it('refreshes when the plugin says its sync changed (plugin.<id>.sync.status)', async () => {
    let reads = 0;
    const { host } = renderPage(<WebsitePanel />, { mode: 'panel', routes: linkedRoutes({ 'GET /platforms/aufpv': () => ((reads += 1), { body: platform }) }) });
    await screen.findByRole('heading', { name: 'Publish online' });
    await waitFor(() => expect(reads).toBeGreaterThan(0));
    const before = reads;
    host.emit('plugin.au.org.aufpv.platform.sync.status', { state: 'syncing' });
    await waitFor(() => expect(reads).toBeGreaterThan(before));
  });

  it('turns down a lap correction in place (an inline panel has no room for a modal)', async () => {
    const user = userEvent.setup();
    let reason = '';
    const { host, container } = renderPage(<WebsitePanel />, {
      mode: 'panel',
      routes: linkedRoutes({ 'POST /platforms/aufpv/lap-corrections/7/reject': (init) => ((reason = JSON.parse(String(init.body)).reason), { body: { ...correction, status: 'rejected' } }) }),
    });
    const list = await screen.findByRole('list', { name: 'Lap corrections' });
    await user.click(within(list).getByRole('button', { name: 'Reject' }));
    const dialog = await screen.findByRole('dialog', { name: 'Turn down Nova’s correction?' });
    expect(container.contains(dialog)).toBe(true); // drawn in the panel, not over the page
    await user.type(within(dialog).getByRole('textbox'), 'Video shows a clean pass');
    await user.click(within(dialog).getByRole('button', { name: 'Turn down' }));
    await waitFor(() => expect(reason).toBe('Video shows a clean pass'));
    await waitFor(() => expect(host.toasts.map((t) => t.title)).toContain('Turned down'));
  });

  it('asks the app to confirm before applying one', async () => {
    const user = userEvent.setup();
    let applied = false;
    const { host } = renderPage(<WebsitePanel />, { mode: 'panel', routes: linkedRoutes({ 'POST /platforms/aufpv/lap-corrections/7/apply': () => ((applied = true), { body: { ...correction, status: 'applied' } }) }) });
    const list = await screen.findByRole('list', { name: 'Lap corrections' });
    host.confirmAnswer = false;
    await user.click(within(list).getByRole('button', { name: 'Apply' }));
    await waitFor(() => expect(host.confirms).toHaveLength(1));
    expect(host.confirms[0]).toMatchObject({ title: 'Apply to Nova?', confirmLabel: 'Apply' });
    expect(applied).toBe(false);
    host.confirmAnswer = true;
    await user.click(within(list).getByRole('button', { name: 'Apply' }));
    await waitFor(() => expect(applied).toBe(true));
  });

  it('unlinks after the app’s confirm, through the plugin', async () => {
    const user = userEvent.setup();
    let unlinked = false;
    const { host } = renderPage(<WebsitePanel />, { mode: 'panel', routes: linkedRoutes({ 'DELETE /platforms/aufpv/link': () => ((unlinked = true), { status: 204 }) }) });
    const row = await screen.findByTestId('aufpv-row');
    await user.click(within(row).getByRole('button', { name: 'Unlink' }));
    await waitFor(() => expect(unlinked).toBe(true));
    expect(host.confirms[0]).toMatchObject({ title: 'Unlink from AUFPV?', destructive: true });
    expect(host.calls.find((c) => c.key === 'DELETE /platforms/aufpv/link')?.via).toBe('http');
  });

  it('goes to another app screen through the app (See rounds, Go to race day…)', async () => {
    const user = userEvent.setup();
    const { host } = renderPage(<WebsitePanel />, { mode: 'panel', routes: linkedRoutes({ 'GET /platforms/aufpv': () => ({ body: { ...platform, linked: false, status: { ...platform.status, state: 'unlinked' } } }) }) });
    const signIn = await screen.findByRole('link', { name: 'Sign in' });
    await user.click(signIn);
    expect(host.navigations).toEqual(['/settings/website']);
  });
});

describe('All events → Your clubs → AUFPV (events.list.sites)', () => {
  it('lists each club’s upcoming events and sets one up here with its pilots', async () => {
    const user = userEvent.setup();
    const routes: Routes = {
      'GET /events': () => ({ body: { items: [], nextCursor: null } }),
      'GET /account': () => ({ body: { choice: 'offline', showWelcome: false, signedIn: false, summary: '', laptopName: '', sites: [] } }),
      'GET /clubsite': () => ({ body: { paired: false, siteUrl: '', state: 'unpaired', events: [] } }),
      'GET /platforms/aufpv': () => ({ body: platform }),
      'GET /platforms/aufpv/all-club-events': () => ({
        body: { clubs: [{ clubId: 'riverside', club: 'Riverside FPV', site: 'https://riverside.aufpv.org.au', live: true, events: [{ id: '31', name: 'Spring Cup', start: '2026-12-12T08:00:00+10:00', registered: 12 }] }] },
      }),
      'POST /events': () => ({ status: 201, body: { id: 'e9' } }),
      'POST /events/e9/activate': () => ({ body: {} }),
      'PUT /events/e9/platform-links/club-event': () => ({ body: {} }),
      'GET /platforms/aufpv/club-events/31/registrations': () => ({ body: { registrations: [], rounds: 0 } }),
      'POST /events/e9/imports/aufpv-pilot-pack/fetch': () => ({ status: 201, body: { id: 'imp1', source: 'aufpv-pilot-pack', status: 'preview', pilots: [] } }),
    };
    const { host } = renderPage(<ClubEventsPanel />, { mode: 'panel', routes, init: { context: { localIds: [] } } });
    const group = await screen.findByRole('group', { name: 'Riverside FPV' });
    expect(within(group).getByText('Spring Cup')).toBeInTheDocument();
    expect(within(group).getByRole('link', { name: 'New event for Riverside FPV' })).toHaveAttribute('href', '/events/new?for=au.org.aufpv.platform%2Faufpv&club=riverside&name=Riverside+FPV&site=https%3A%2F%2Friverside.aufpv.org.au');
    await user.click(within(group).getByRole('button', { name: 'Set up this event' }));
    expect(await screen.findByText(/is set up/)).toBeInTheDocument();
    await waitFor(() => expect(host.keys).toContain('POST /events/e9/imports/aufpv-pilot-pack/fetch'));
    const via = Object.fromEntries(host.calls.map((c) => [c.key, c.via]));
    expect(via).toMatchObject({
      'POST /events': 'api',
      'POST /events/e9/activate': 'api',
      'PUT /events/e9/platform-links/club-event': 'http',
      'GET /platforms/aufpv/club-events/31/registrations': 'http',
      'POST /events/e9/imports/aufpv-pilot-pack/fetch': 'http',
    });
  });
});

describe('New event → From a club event (events.new.pilotSources, a source dialog)', () => {
  it('closes with the pick: the event, everyone registered, and their AUFPV ids', async () => {
    const user = userEvent.setup();
    const { host } = renderPage(<ClubEventPilotsDialog />, {
      mode: 'dialog',
      routes: {
        'GET /events': () => ({ body: { items: [] } }),
        'GET /platforms/aufpv/all-club-events': () => ({ body: { clubs: [{ clubId: 'riverside', club: 'Riverside FPV', site: 'x', live: true, events: [{ id: '31', name: 'Spring Cup', registered: 2 }] }] } }),
        'GET /platforms/aufpv/club-events/31/registrations': () => ({ body: { registrations: [{ name: 'Nova', pilotId: '11', appPilotId: 'p1' }, { name: 'Hex', pilotId: '' }] } }),
      },
    });
    await user.click(await screen.findByRole('button', { name: 'Bring in pilots' }));
    await waitFor(() => expect(host.closes).toHaveLength(1));
    expect(host.closes[0]!.result).toEqual({
      id: '31',
      name: 'Spring Cup',
      club: 'riverside',
      clubName: 'Riverside FPV',
      registered: 2,
      names: ['Nova', 'Hex'],
      people: [
        { name: 'Nova', pilotId: '11', appPilotId: 'p1' },
        { name: 'Hex', pilotId: '' },
      ],
    });
  });
});

describe('Send to a site → AUFPV (events.event.sendTo)', () => {
  it('sends the event to the likely club event and tells the app it is done', async () => {
    const user = userEvent.setup();
    let sent: unknown;
    const { host } = renderPage(<SendToPanel />, {
      mode: 'panel',
      init: { context: { eventId: 'e1', name: 'Club Night', date: '2026-11-07' } },
      routes: {
        'GET /events': () => ({ body: { items: [ev] } }),
        'GET /events/e1': () => ({ body: { ...ev, start: '2026-11-07T08:00:00Z', end: null, location: '', archived: false } }),
        'GET /platforms/aufpv': () => ({ body: platform }),
        'GET /platforms/aufpv/clubs': () => ({ body: { clubs: [{ id: 'riverside', clubName: 'Riverside FPV', siteUrl: 'x', live: true, via: 'laptop' }] } }),
        'GET /events/e1/send-to-site/aufpv': () => ({ body: { club: 'riverside', clubName: 'Riverside FPV', events: [{ id: 31, title: 'Club Night', date: '7 Nov', suggested: true, same: false }] } }),
        'POST /events/e1/send-to-site/aufpv': (init) => ((sent = JSON.parse(String(init.body))), { body: { clubName: 'Riverside FPV', created: false } }),
      },
    });
    await screen.findByText('likely this one', { exact: false });
    await user.click(screen.getByRole('button', { name: 'Send to this event' }));
    await waitFor(() => expect(host.closes).toEqual([{ result: { sent: true } }]));
    expect(sent).toEqual({ club: 'riverside', siteEventId: 31 });
    expect(host.toasts[0]).toMatchObject({ title: 'Sent to Riverside FPV on AUFPV', tone: 'success' });
  });
});

describe('Check-in → Import AUFPV pilot pack (checkin.importSources, a dialog page)', () => {
  it('uploads the pack to the plugin and commits the preview with the app', async () => {
    const preview = {
      id: 'imp1',
      source: 'aufpv-pilot-pack',
      status: 'preview',
      fileName: 'pack.zip',
      pilots: [{ callsign: 'Nova', match: { kind: 'none' }, proposedAction: 'create' }],
    };
    let file: unknown;
    const { host } = renderPage(<ImportPackDialog />, {
      mode: 'dialog',
      init: { context: { eventId: 'e1' } },
      routes: {
        'GET /events': () => ({ body: { items: [ev] } }),
        'POST /events/e1/imports/aufpv-pilot-pack': (init) => ((file = init.file), { status: 201, body: preview }),
        'POST /imports/imp1/commit': () => ({ body: { ...preview, status: 'committed', result: { createdPilotIds: ['p1'], registeredCount: 1 } } }),
      },
    });
    const input = await waitFor(() => {
      const el = document.querySelector('input[type=file]');
      if (!el) throw new Error('no file input');
      return el as HTMLInputElement;
    });
    fireEvent.change(input, { target: { files: [new File([new Uint8Array([80, 75])], 'pack.zip', { type: 'application/zip' })] } });
    expect(await screen.findByRole('heading', { name: 'pack.zip' })).toBeInTheDocument();
    expect(file).toMatchObject({ contentType: 'application/zip', fileName: 'pack.zip' });
    fireEvent.click(screen.getByTestId('import-commit'));
    expect(await screen.findByText('Pilot pack imported')).toBeInTheDocument();
    expect(host.calls.find((c) => c.key === 'POST /imports/imp1/commit')?.via).toBe('api');
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(host.closes).toEqual([{}]);
  });
});
