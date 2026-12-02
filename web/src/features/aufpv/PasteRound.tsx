import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId, useMemo, useRef, useState, type DragEvent, type ReactNode } from 'react';
import { api, ApiError } from '@/api';
import { useCurrentEvent } from '@/app/CurrentEvent';
import { t, tr } from '@/i18n';
import { Badge, Button, ButtonLink, Card, CardHeader, EmptyState, Icon, Textarea, TextInput, useToast } from '@/ui';
import type { ImportPreview } from './api';
import { matchBadge, parsePaste } from './lib';

const EXAMPLE = '[{"externalRaceId":812,"pilots":[{"name":"Nova","externalPilotId":31,"channel":"R1"}, …]}]';

/**
 * Paste Round: bring a round from an AUFPV bracket ("⧉ copy" on the bracket page) in as heats here,
 * with the bracket's race and pilot ids kept so results flow back into the bracket.
 */
export function PasteRound() {
  const { eventId, event } = useCurrentEvent();
  const qc = useQueryClient();
  const toast = useToast();
  const [text, setText] = useState('');
  const [roundName, setRoundName] = useState('');
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [done, setDone] = useState<ImportPreview | null>(null);
  const [over, setOver] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const hintId = useId();
  const parsed = useMemo(() => parsePaste(text), [text]);
  const showError = text.trim() !== '' && !parsed.ok;

  const make = useMutation({
    mutationFn: () => {
      if (!parsed.ok) throw new Error(parsed.error);
      return api.post<ImportPreview>(`/events/${eventId}/imports/paste-round`, { races: parsed.races, ...(roundName.trim() ? { roundName: roundName.trim() } : {}) });
    },
    onSuccess: (p) => setPreview(p),
    onError: (e) => toast({ title: t('Couldn’t read that round'), description: ApiError.is(e) ? e.userMessage : String(e), tone: 'danger' }),
  });
  const commit = useMutation({
    mutationFn: (id: string) =>
      api.post<ImportPreview>(`/imports/${id}/commit`, { createRound1FromGroups: true, registerForEvent: true, keepExternalIds: true, applyChannels: true, createPilots: true }, { idempotencyKey: true }),
    onSuccess: (p) => {
      setDone(p);
      setPreview(null);
      setText('');
      setRoundName('');
      void qc.invalidateQueries();
    },
    onError: (e) => toast({ title: t('Couldn’t add the round'), description: ApiError.is(e) ? e.userMessage : undefined, tone: 'danger' }),
  });
  const discard = () => {
    if (preview) void api.del(`/imports/${preview.id}`).catch(() => undefined);
    setPreview(null);
  };

  const readFile = (f: File | undefined) => {
    if (!f) return;
    if (f.size > 1024 * 1024) {
      toast({ title: t('That file is too big'), description: t('A pasted round is a few KB of JSON.'), tone: 'warning' });
      return;
    }
    void f.text().then(setText);
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    const f = e.dataTransfer.files[0];
    if (f) readFile(f);
    else setText(e.dataTransfer.getData('text'));
  };

  if (!eventId) {
    return (
      <Card id="paste-round" className="aufpv-card">
        <EmptyState size="sm" icon="bracket" title={t('Paste a round from AUFPV')} description={t('Create or pick an event first — the round is added to it.')} />
      </Card>
    );
  }
  return (
    <Card as="section" id="paste-round" aria-labelledby="aufpv-paste-title" className="aufpv-card">
      <CardHeader
        id="aufpv-paste-title"
        title={t('Paste a round from AUFPV')}
        subtitle={
          event
            ? tr('On the AUFPV bracket, press <kbd>⧉</kbd> on a round, then paste it here. Heats keep their bracket ids, so results go back into the bracket for “{name}”.', {
                kbd: (c: ReactNode) => <kbd className="aufpv-kbd">{c}</kbd>,
                name: event.name,
              })
            : tr('On the AUFPV bracket, press <kbd>⧉</kbd> on a round, then paste it here. Heats keep their bracket ids, so results go back into the bracket.', {
                kbd: (c: ReactNode) => <kbd className="aufpv-kbd">{c}</kbd>,
              })
        }
      />
      {done ? (
        <div className="aufpv-paste-done" role="status">
          <Icon name="check-circle" className="aufpv-paste-done__icon" />
          <div>
            <p className="aufpv-paste-done__title">{t('Round added')}</p>
            <p className="aufpv-muted">
              {t('{count, plural, one {# heat} other {# heats}}', { count: done.result?.raceIds?.length ?? 0 })} ·{' '}
              {t('{count, plural, one {# new pilot} other {# new pilots}}', { count: done.result?.createdPilotIds?.length ?? 0 })} ·{' '}
              {t('{count, plural, one {# pilot registered} other {# pilots registered}}', { count: done.result?.registeredCount ?? 0 })}
            </p>
          </div>
          <div className="aufpv-paste-done__actions">
            <ButtonLink to="/" variant="secondary" iconEnd="chevron-right">
              {t('See rounds')}
            </ButtonLink>
            <Button variant="plain" onClick={() => setDone(null)}>
              {t('Paste another')}
            </Button>
          </div>
        </div>
      ) : preview ? (
        <PreviewView preview={preview} onBack={discard} onCommit={() => commit.mutate(preview.id)} committing={commit.isPending} />
      ) : (
        <div className="aufpv-paste">
          <div
            className={`aufpv-paste__drop${over ? ' is-over' : ''}`}
            onDragEnter={(e) => {
              e.preventDefault();
              setOver(true);
            }}
            onDragOver={(e) => e.preventDefault()}
            onDragLeave={() => setOver(false)}
            onDrop={onDrop}
          >
            <label className="aufpv-field-label" htmlFor="aufpv-paste-text">
              {t('Round from the bracket')}
            </label>
            <Textarea
              id="aufpv-paste-text"
              mono
              autosize
              maxRows={12}
              rows={4}
              value={text}
              placeholder={EXAMPLE}
              invalid={showError}
              aria-describedby={hintId}
              onChange={(e) => setText(e.target.value)}
              spellCheck={false}
            />
            <p id={hintId} className={showError ? 'aufpv-error' : 'aufpv-muted aufpv-small'} aria-live="polite">
              {showError
                ? parsed.ok
                  ? ''
                  : parsed.error
                : parsed.ok
                  ? `${t('{count, plural, one {# heat} other {# heats}}', { count: parsed.heats })} · ${t('{count, plural, one {# pilot} other {# pilots}}', { count: parsed.pilots })}`
                  : t('Or drop the .json file here.')}
            </p>
          </div>
          <div className="aufpv-paste__row">
            <div className="aufpv-paste__name">
              <label className="aufpv-field-label" htmlFor="aufpv-paste-round">
                {t('Round name')} <span className="aufpv-muted">{t('(optional)')}</span>
              </label>
              <TextInput id="aufpv-paste-round" value={roundName} maxLength={60} placeholder={t('e.g. Winners · Round 2')} onChange={(e) => setRoundName(e.target.value)} />
            </div>
            <div className="aufpv-paste__actions">
              <input ref={fileInput} type="file" accept=".json,application/json,text/plain" hidden onChange={(e) => readFile(e.target.files?.[0])} />
              <Button variant="plain" icon="upload" onClick={() => fileInput.current?.click()}>
                {t('Open file…')}
              </Button>
              <Button variant="primary" onClick={() => make.mutate()} disabled={!parsed.ok} loading={make.isPending}>
                {t('Preview')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}

function PreviewView({ preview, onBack, onCommit, committing }: { preview: ImportPreview; onBack: () => void; onCommit: () => void; committing: boolean }) {
  const byName = new Map((preview.pilots ?? []).map((p) => [p.callsign.toLowerCase(), p]));
  const c = preview.counts ?? {};
  return (
    <div className="aufpv-preview">
      <p className="aufpv-preview__summary">
        <Badge tone="accent">{t('{count, plural, one {# heat} other {# heats}}', { count: c.groups ?? preview.groups?.length ?? 0 })}</Badge>
        <Badge tone="success">{t('{count, plural, one {# pilot on file} other {# pilots on file}}', { count: c.matched ?? 0 })}</Badge>
        {c.new ? <Badge tone="info">{t('{count, plural, one {# new pilot} other {# new pilots}}', { count: c.new })}</Badge> : null}
        {c.fuzzy ? <Badge tone="warning">{t('{count, plural, one {# close match} other {# close matches}}', { count: c.fuzzy })}</Badge> : null}
      </p>
      {preview.warnings?.length ? (
        <ul className="aufpv-warnings" aria-label={t('Things to check')}>
          {preview.warnings.map((w, i) => (
            <li key={i}>
              <Icon name="warning" size="1em" /> {w.message}
            </li>
          ))}
        </ul>
      ) : null}
      <ol className="aufpv-heats" aria-label={t('Heats')}>
        {(preview.groups ?? []).map((g, i) => (
          <li key={i} className="aufpv-heat">
            <p className="aufpv-heat__title">
              {g.name}
              {g.externalRaceId ? <span className="aufpv-muted aufpv-mono"> · {t('bracket #{id}', { id: g.externalRaceId })}</span> : null}
            </p>
            <ul className="aufpv-heat__pilots">
              {g.pilots.map((p, j) => {
                if (!p.callsign) {
                  return (
                    <li key={j} className="aufpv-heat__pilot is-empty">
                      <span className="aufpv-lane" style={{ background: `var(--lane-${(j % 8) + 1})` }} aria-hidden="true" />
                      <span className="aufpv-muted">{t('Empty seat')}</span>
                      {p.channel ? <span className="aufpv-mono aufpv-muted">{p.channel}</span> : null}
                    </li>
                  );
                }
                const row = byName.get(p.callsign.toLowerCase());
                const b = matchBadge(row?.match.kind ?? 'none');
                return (
                  <li key={j} className="aufpv-heat__pilot">
                    <span className="aufpv-lane" style={{ background: `var(--lane-${(j % 8) + 1})` }} aria-hidden="true" />
                    <span className="aufpv-heat__name">{p.callsign}</span>
                    {p.channel ? <span className="aufpv-mono">{p.channel}</span> : null}
                    <Badge tone={b.tone} size="sm">
                      {b.label}
                    </Badge>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ol>
      <div className="aufpv-preview__actions">
        <Button variant="secondary" onClick={onBack} disabled={committing}>
          {t('Back')}
        </Button>
        <Button variant="primary" icon="check" onClick={onCommit} loading={committing}>
          {t('Add round')}
        </Button>
      </div>
    </div>
  );
}
