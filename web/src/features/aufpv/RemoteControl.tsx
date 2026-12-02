import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError, useLive } from '@/api';
import { msg, t, tVar } from '@/i18n';
import { Badge, Card, CardHeader, Skeleton, Switch, useToast } from '@/ui';
import { aufpvKeys, PLATFORM, usePlatform } from './api';
import { ago } from './lib';
import { remoteSummary, websiteBadge, type RemoteControlView } from './remote';

const SWITCHES: { key: 'remoteControl' | 'confirmOnStop' | 'marshalRelay' | 'deckRelay'; label: string; hint: string }[] = [
  { key: 'remoteControl', label: msg('Let the website run race control'), hint: msg('Cue, start and stop heats and push bracket and time-trial rounds from your club page, a phone or the race-day deck.') },
  { key: 'confirmOnStop', label: msg('Confirm results when the website stops a heat'), hint: msg('Results go straight back to the bracket, as they always have. Off: you confirm each heat here first.') },
  { key: 'marshalRelay', label: msg('Let the website’s marshal page edit runs'), hint: msg('Its signal traces and lap edits come from this laptop and its timer.') },
  { key: 'deckRelay', label: msg('Run Stream Deck keys pressed on the website'), hint: msg('OBS actions, web requests and multi actions from an imported Stream Deck.') },
];

/** Settings → Website & sharing: what the club website may do on this laptop, and what it last did. */
export function RemoteControl() {
  const platform = usePlatform();
  const qc = useQueryClient();
  const toast = useToast();
  const linked = !!platform.data?.linked;
  const q = useQuery({
    queryKey: aufpvKeys.custom('remote-control'),
    queryFn: () => api.get<RemoteControlView>(`${PLATFORM}/remote-control`),
    enabled: linked,
    refetchInterval: 5000,
  });
  useLive('sync.status', () => void qc.invalidateQueries({ queryKey: aufpvKeys.custom('remote-control') }));
  if (!linked) return null;
  const v = q.data;
  const set = async (key: string, on: boolean) => {
    try {
      await api.patch(PLATFORM, { settings: { [key]: on } });
      await Promise.all([qc.invalidateQueries({ queryKey: aufpvKeys.custom('remote-control') }), qc.invalidateQueries({ queryKey: aufpvKeys.detail('aufpv') })]);
    } catch (e) {
      toast({ title: t('Couldn’t change that'), description: ApiError.is(e) ? e.userMessage : undefined, tone: 'danger' });
    }
  };
  const badge = websiteBadge(v?.website);
  return (
    <Card as="section" aria-labelledby="aufpv-rc-title" className="aufpv-card" id="remote-control">
      <CardHeader
        id="aufpv-rc-title"
        title={
          <>
            {t('Race day from the club website')}{' '}
            <Badge tone={badge.tone} size="sm">
              {badge.label}
            </Badge>
          </>
        }
        subtitle={t('Your club page can run heats on this laptop, push bracket rounds to it and use its timer for marshalling. The laptop tells the website what it can do every few seconds.')}
      />
      {q.isPending ? (
        <Skeleton variant="text" lines={3} />
      ) : v ? (
        <>
          <p className="aufpv-muted" data-testid="remote-summary">
            {remoteSummary(v)}
          </p>
          <div className="aufpv-rc-switches">
            {SWITCHES.map((s) => (
              <label key={s.key} className="aufpv-rc-switch">
                <span>
                  <strong>{tVar(s.label)}</strong>
                  <span className="aufpv-muted">{tVar(s.hint)}</span>
                </span>
                <Switch checked={v[s.key]} aria-label={tVar(s.label)} onChange={(on: boolean) => void set(s.key, on)} />
              </label>
            ))}
          </div>
          {v.commands.length ? (
            <ul className="aufpv-rc-log" aria-label={t('From the website')}>
              {v.commands.slice(0, 8).map((c) => (
                <li key={`${c.site}-${c.id}`}>
                  <Badge tone={c.result.ok ? 'success' : 'danger'} size="sm">
                    {c.result.ok ? t('Done') : t('Refused')}
                  </Badge>
                  <span>
                    {c.label}
                    <span className="aufpv-muted"> — {c.result.detail || (c.result.ok ? t('done') : t('refused'))}</span>
                  </span>
                  <span className="aufpv-muted">
                    {c.site === 'cloud' ? 'fpv-race-pits Cloud · ' : ''}
                    {ago(c.receivedAt)}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
        </>
      ) : null}
    </Card>
  );
}
