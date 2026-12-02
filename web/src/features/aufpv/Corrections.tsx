import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api, ApiError } from '@/api';
import { msg, t, tVar } from '@/i18n';
import { Badge, Button, Card, CardHeader, Dialog, EmptyState, Field, Skeleton, Textarea, useConfirm, useToast } from '@/ui';
import { aufpvKeys, PLATFORM, useCorrections, type IncomingLapCorrection } from './api';
import { ago, correctionSummary, correctionTone } from './lib';

const STATUS_LABEL: Record<IncomingLapCorrection['status'], string> = {
  pending: msg('Waiting for you'),
  applied: msg('Applied'),
  rejected: msg('Turned down'),
  failed: msg('Couldn’t apply'),
};

/**
 * Lap corrections approved on the AUFPV lap-review page. They wait here for the race director: Apply
 * changes the heat through race control (results recalculate), Reject tells AUFPV why not.
 */
export function Corrections({ linked }: { linked: boolean }) {
  const q = useCorrections();
  const [showAll, setShowAll] = useState(false);
  const list = q.data ?? [];
  const pending = list.filter((c) => c.status === 'pending');
  const decided = list.filter((c) => c.status !== 'pending');
  if (!linked && list.length === 0 && !q.isError) return null;

  return (
    <Card as="section" aria-labelledby="aufpv-corr-title" className="aufpv-card">
      <CardHeader
        id="aufpv-corr-title"
        title={
          <>
            {t('Lap corrections from AUFPV')}{' '}
            {pending.length ? (
              <Badge tone="warning" size="sm">
                {t('{count} waiting', { count: pending.length })}
              </Badge>
            ) : null}
          </>
        }
        subtitle={t('When the lap review on your club page finds a false or missed crossing, the fix comes here for you to approve.')}
      />
      {q.isPending ? (
        <Skeleton variant="text" lines={3} />
      ) : q.isError ? (
        <EmptyState
          size="sm"
          icon="warning"
          tone="danger"
          title={t('Couldn’t load corrections')}
          description={ApiError.is(q.error) ? q.error.userMessage : undefined}
          actions={
            <Button variant="secondary" icon="refresh" onClick={() => void q.refetch()}>
              {t('Try again')}
            </Button>
          }
        />
      ) : pending.length === 0 && !showAll ? (
        <div className="aufpv-corr-empty">
          <p className="aufpv-muted">{t('No corrections waiting. New ones appear here the moment AUFPV approves them.')}</p>
          {decided.length ? (
            <Button variant="plain" size="sm" onClick={() => setShowAll(true)}>
              {t('Show {count} earlier', { count: decided.length })}
            </Button>
          ) : null}
        </div>
      ) : (
        <>
          <ul className="aufpv-corr" aria-label={t('Lap corrections')}>
            {(showAll ? list : pending).map((c) => (
              <CorrectionRow key={c.id} c={c} />
            ))}
          </ul>
          {decided.length ? (
            <Button variant="plain" size="sm" onClick={() => setShowAll((v) => !v)}>
              {showAll ? t('Show only waiting') : t('Show {count} earlier', { count: decided.length })}
            </Button>
          ) : null}
        </>
      )}
    </Card>
  );
}

function CorrectionRow({ c }: { c: IncomingLapCorrection }) {
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const base = `${PLATFORM}/lap-corrections/${c.id}`;
  const done = () => void qc.invalidateQueries({ queryKey: aufpvKeys.all });
  const apply = useMutation({
    mutationFn: () => api.post<IncomingLapCorrection>(`${base}/apply`, undefined, { idempotencyKey: true }),
    onSuccess: () => {
      toast({
        title: t('Correction applied'),
        description: c.pilot
          ? t('{pilot}’s laps and the results are updated. AUFPV has been told.', { pilot: c.pilot })
          : t('The pilot’s laps and the results are updated. AUFPV has been told.'),
        tone: 'success',
      });
      done();
    },
    onError: (e) => {
      toast({ title: t('Couldn’t apply it'), description: ApiError.is(e) ? e.userMessage : undefined, tone: 'danger' });
      done();
    },
  });
  const reject = useMutation({
    mutationFn: () => api.post<IncomingLapCorrection>(`${base}/reject`, reason.trim() ? { reason: reason.trim() } : {}, { idempotencyKey: true }),
    onSuccess: () => {
      setRejecting(false);
      toast({ title: t('Turned down'), description: t('AUFPV has been told.') });
      done();
    },
    onError: (e) => toast({ title: t('Couldn’t send that'), description: ApiError.is(e) ? e.userMessage : undefined, tone: 'danger' }),
  });
  const what = correctionSummary(c);
  const who = c.pilot || t('A pilot');
  return (
    <li className="aufpv-corr__row">
      <div className="aufpv-corr__text">
        <span className="aufpv-corr__title">
          {who}
          {c.race ? <span className="aufpv-muted"> · {c.race}</span> : null}
        </span>
        <span>{what}</span>
        <span className="aufpv-muted aufpv-small">
          {t('Received {ago}', { ago: ago(c.receivedAt) })}
          {c.detail && c.status !== 'pending' ? ` · ${c.detail}` : ''}
        </span>
      </div>
      {c.status === 'pending' ? (
        <div className="aufpv-corr__actions">
          <Button variant="secondary" size="sm" onClick={() => setRejecting(true)} disabled={apply.isPending}>
            {t('Reject')}
          </Button>
          <Button
            variant="primary"
            size="sm"
            loading={apply.isPending}
            onClick={() =>
              void confirm({
                title: t('Apply to {who}?', { who }),
                description: c.race
                  ? t('{what} in {race}. Laps and results recalculate straight away.', { what, race: c.race })
                  : t('{what}. Laps and results recalculate straight away.', { what }),
                confirmLabel: t('Apply'),
              }).then((ok) => ok && apply.mutate())
            }
          >
            {t('Apply')}
          </Button>
        </div>
      ) : (
        <Badge tone={correctionTone(c.status)} size="sm">
          {tVar(STATUS_LABEL[c.status])}
        </Badge>
      )}
      <Dialog
        open={rejecting}
        onOpenChange={setRejecting}
        title={t('Turn down {who}’s correction?', { who })}
        description={t('The lap stays as it is here. Your reason goes back to the lap review on AUFPV.')}
        actions={
          <>
            <Button variant="secondary" onClick={() => setRejecting(false)}>
              {t('Keep it waiting')}
            </Button>
            <Button variant="destructive" loading={reject.isPending} onClick={() => reject.mutate()}>
              {t('Turn down')}
            </Button>
          </>
        }
      >
        <Field label={t('Reason (optional)')} hint={t('e.g. Video shows a clean pass')}>
          <Textarea value={reason} maxLength={200} rows={2} onChange={(e) => setReason(e.target.value)} />
        </Field>
      </Dialog>
    </li>
  );
}
