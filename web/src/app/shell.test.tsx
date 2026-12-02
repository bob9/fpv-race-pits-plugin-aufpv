import { act, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@/i18n';
import de from '@/i18n/locales/de.json';
import { renderPage } from '@/test/host';
import { usePageContext } from './init';

function Hello() {
  const ctx = usePageContext<{ eventId?: string }>();
  return (
    <p>
      {t('Publish online')} · {ctx.eventId}
    </p>
  );
}

describe('a plugin page’s root', () => {
  it('reads in the app’s language, from its catalog script', async () => {
    // What ui/i18n/de.js does when the page loads it.
    window.__frpAufpvCatalog?.('de', de as Record<string, string>);
    renderPage(<Hello />, { init: { locale: 'de', context: { eventId: 'e7' } } });
    expect(await screen.findByText('Online veröffentlichen · e7')).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('de');
  });

  it('follows the app’s theme when it changes', async () => {
    const { host } = renderPage(<Hello />, { init: { mode: 'light', theme: { '--accent': '#111111' } } });
    await screen.findByText(/Publish online/);
    expect(document.documentElement.dataset.theme).toBe('light');
    act(() => host.bridge.receive({ type: 'fpvracepits:theme', theme: { '--accent': '#22aa22' }, tokens: { '--radius-md': '4px' }, mode: 'dark' }));
    expect(document.documentElement.style.getPropertyValue('--accent')).toBe('#22aa22');
    expect(document.documentElement.style.getPropertyValue('--radius-md')).toBe('4px');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('every page’s messages have the app’s translations where the app has them', () => {
    // Spot checks across the catalogs scripts/extract-i18n.mjs wrote (src/i18n/locales).
    expect((de as Record<string, string>)['Connect AUFPV']).toBe('AUFPV verbinden');
    expect(Object.keys(de).length).toBeGreaterThan(300);
  });
});
