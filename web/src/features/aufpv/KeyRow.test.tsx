import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderPage } from '@/test/host';
import { AufpvKeyRow } from './PublishOnline';

describe('Your AUFPV key', () => {
  it('connects with the key alone and names the club', async () => {
    const sent: unknown[] = [];
    const { host } = renderPage(<AufpvKeyRow />, {
      routes: {
        'PATCH /platforms/aufpv': (init) => {
          sent.push(JSON.parse(String(init.body)));
          return { body: { id: 'aufpv', linked: true, enabled: true, account: { clubName: 'Riverside FPV', siteUrl: 'https://aufpv.org.au' }, status: { state: 'linked' } } };
        },
      },
    });
    const btn = await screen.findByRole('button', { name: 'Connect with key' });
    expect(btn).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Your AUFPV key'), { target: { value: 'ddi_0123456789abcdef0123' } });
    expect(screen.queryByLabelText(/AUFPV address/)).not.toBeInTheDocument(); // only under Advanced
    fireEvent.click(btn);
    await waitFor(() => expect(sent).toEqual([{ settings: { laptopKey: 'ddi_0123456789abcdef0123' } }]));
    // The app shows the toast (bridge `toast`).
    await waitFor(() => expect(host.toasts.map((t) => t.title)).toContain('Connected to Riverside FPV on AUFPV'));
    // AUFPV's own route went through the plugin's `http` action, never the app's API.
    expect(host.calls.filter((c) => c.key.includes('/platforms/'))).toEqual([expect.objectContaining({ key: 'PATCH /platforms/aufpv', via: 'http' })]);
  });
});
