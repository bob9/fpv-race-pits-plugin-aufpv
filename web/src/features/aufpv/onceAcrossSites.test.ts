import { describe, expect, it } from 'vitest';
import { onceAcrossSites, type ClubEventsGroup } from './ClubEvents';

const group = (events: ClubEventsGroup['events']): ClubEventsGroup => ({
  clubId: 'riverside',
  club: 'Riverside FPV',
  site: 'https://riversidefpv.example',
  live: true,
  events,
});

describe('an event on both sites is listed once, under the site it came from', () => {
  it('an AUFPV event the app sent there shows under the club website', () => {
    const { groups, days } = onceAcrossSites(
      [
        group([
          { id: '9', name: 'Winter Cup', registered: 0, appEventId: 'app-1' },
          { id: '10', name: 'AUFPV round', registered: 3 },
        ]),
      ],
      [{ id: 'evt_1', appId: 'app-1' }],
    );
    expect(groups[0]!.events.map((e) => e.id)).toEqual(['10']);
    expect(days.map((d) => d.id)).toEqual(['evt_1']);
  });

  it('the club website copy of an AUFPV competition shows under AUFPV', () => {
    const { groups, days } = onceAcrossSites(
      [group([{ id: '10', name: 'AUFPV round', registered: 3, linkedEventId: 'local-7' }])],
      [
        { id: 'evt_2', appId: 'local-7' },
        { id: 'evt_3', appId: 'other' },
      ],
    );
    expect(groups[0]!.events).toHaveLength(1);
    expect(days.map((d) => d.id)).toEqual(['evt_3']);
  });
});
