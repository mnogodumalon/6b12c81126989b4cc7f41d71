import { useMemo, useState } from 'react';
import { IconPlus, IconUsers, IconAlertCircle, IconMusic, IconUserPlus } from '@tabler/icons-react';
import { format } from 'date-fns';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import type { Stueckliste, Teilnahme } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import { lookupKey } from '@/lib/formatters';
import { tx, appLabel } from '@/i18n';
import { gruss, namen, useClock } from '@/lib/polish';
import { DashboardGrid } from '@/components/DashboardGrid';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { WorkList } from '@/components/WorkList';
import { ChartWidget, type ChartRow } from '@/components/widgets/ChartWidget';
import { RepertoireAbstimmungQr } from '@/components/widgets/JoinQr';

type Counts = { ja: number; nein: number; vielleicht: number; total: number };

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { stueckliste, teilnahme, antworten } = data;
  const crud = useEntityCrud(data);
  const clock = useClock();
  const [onlyFew, setOnlyFew] = useState(false);

  // Votes per piece — counts only, never names.
  const countsById = useMemo(() => {
    const m = new Map<string, Counts>();
    for (const a of antworten) {
      const id = extractRecordId(a.fields.stueck);
      if (!id) continue;
      const c = m.get(id) ?? { ja: 0, nein: 0, vielleicht: 0, total: 0 };
      const k = lookupKey(a.fields.antwort);
      if (k === 'ja') c.ja++;
      else if (k === 'nein') c.nein++;
      else if (k === 'wenn_noetig') c.vielleicht++;
      else continue;
      c.total++;
      m.set(id, c);
    }
    return m;
  }, [antworten]);

  const participants = teilnahme.length;
  const threshold = Math.max(1, Math.ceil(participants / 2));
  const countsOf = (s: Stueckliste): Counts => countsById.get(s.record_id) ?? { ja: 0, nein: 0, vielleicht: 0, total: 0 };

  const ranked = useMemo(
    () => [...stueckliste].sort((a, b) => {
      const ca = countsOf(a), cb = countsOf(b);
      return cb.ja - ca.ja || cb.vielleicht - ca.vielleicht || (a.fields.titel ?? '').localeCompare(b.fields.titel ?? '');
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stueckliste, countsById],
  );
  const few = ranked.filter(s => participants > 0 && countsOf(s).total < threshold);
  const shown = onlyFew ? few : ranked;
  const top = ranked[0] && countsOf(ranked[0]).ja > 0 ? ranked[0] : undefined;

  const voiceRows = useMemo<ChartRow<Teilnahme>[]>(
    () => teilnahme.map(t => ({ id: `teilnahme:${t.record_id}`, data: t })),
    [teilnahme],
  );
  const newest = [...teilnahme]
    .sort((a, b) => (b.createdat ?? '').localeCompare(a.createdat ?? ''))
    .slice(0, 5);

  const context = top
    ? tx`Vorne liegt „${top.fields.titel ?? ''}“ von ${top.fields.komponist ?? ''} mit ${countsOf(top).ja} Ja-Stimmen.`
    : stueckliste.length > 0
      ? tx`Noch hat niemand „Ja“ gesagt — teile den Abstimmungslink mit dem Chor.`
      : tx`Lege die ersten Kandidatenstücke an, dann erscheinen sie automatisch auf der Abstimmungsseite.`;

  const few3 = namen(few.map(s => s.fields.titel ?? ''), 3);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight">{gruss(clock)}</h1>
          <p className="text-muted-foreground">{context}</p>
          {few.length > 0 && (
            <p className="text-sm text-muted-foreground">{tx`Noch wenige Antworten: ${few3}`}</p>
          )}
        </div>
        {crud.stueckliste.canWrite && (
          <button
            type="button"
            onClick={() => crud.stueckliste.openCreate({})}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            <IconPlus size={16} className="shrink-0" />
            {tx('Stück hinzufügen')}
          </button>
        )}
      </div>

      <DashboardGrid
        variant="wide"
        kpis={
          <StatStrip>
            <StatStripItem
              title={tx('Teilnehmende')}
              value={participants}
              icon={<IconUsers size={18} className="text-muted-foreground" />}
            />
            <StatStripItem
              title={tx('Wenige Antworten')}
              value={few.length}
              icon={<IconAlertCircle size={18} className="text-muted-foreground" />}
              tone={few.length > 0 ? 'warning' : 'default'}
              onClick={() => setOnlyFew(v => !v)}
              active={onlyFew}
            />
          </StatStrip>
        }
        primary={
          <section className="overflow-hidden rounded-[27px] bg-card px-4 py-5 shadow-lg sm:px-6" aria-label={tx('Ergebnisse je Stück')}>
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                {onlyFew ? tx('Stücke mit wenigen Antworten') : tx('Ergebnisse je Stück')}
              </h2>
              <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />{tx('Ja')}</span>
                <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />{tx('Wenn nötig')}</span>
                <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-rose-400" />{tx('Nein')}</span>
              </div>
            </div>
            {shown.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-10 text-center text-muted-foreground">
                <IconMusic size={48} stroke={1.5} />
                <p className="text-sm">
                  {stueckliste.length === 0 ? tx('Noch keine Stücke in der Liste.') : tx('Alle Stücke haben genug Antworten.')}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {shown.map(s => {
                  const c = countsOf(s);
                  const pct = (n: number) => (c.total > 0 ? (n / c.total) * 100 : 0);
                  const isFew = participants > 0 && c.total < threshold;
                  return (
                    <li key={s.record_id}>
                      <button
                        type="button"
                        onClick={() => crud.stueckliste.openDetail(s)}
                        className="grid w-full min-w-0 grid-cols-1 gap-2 py-3 text-left hover:bg-muted/50 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1.5fr)_auto] md:items-center md:gap-4"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-medium">{s.fields.titel}</div>
                          <div className="truncate text-xs text-muted-foreground">
                            {[s.fields.komponist, s.fields.epoche?.label, s.fields.schwierigkeit?.label].filter(Boolean).join(' · ')}
                          </div>
                        </div>
                        <div className="flex h-3 min-w-0 overflow-hidden rounded-full bg-muted" aria-hidden>
                          <div className="bg-emerald-500" style={{ width: `${pct(c.ja)}%` }} />
                          <div className="bg-amber-400" style={{ width: `${pct(c.vielleicht)}%` }} />
                          <div className="bg-rose-400" style={{ width: `${pct(c.nein)}%` }} />
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 text-sm tabular-nums">
                          <span className="font-semibold text-emerald-700">{tx`${c.ja} Ja`}</span>
                          <span className="text-amber-700">{tx`${c.vielleicht} Wenn nötig`}</span>
                          <span className="text-rose-700">{tx`${c.nein} Nein`}</span>
                          {isFew && <span className="text-xs font-medium text-amber-700">{tx('wenige Antworten')}</span>}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        }
        aside={
          <>
            <ChartWidget<Teilnahme>
              title={tx('Teilnehmende je Stimmlage')}
              rows={voiceRows}
              dimension={{ kind: 'category', accessor: r => r.data.fields.stimmlage, label: tx('Stimmlage') }}
              interaction={{ mode: 'drill', onSegmentClick: seg => {
                const rec = teilnahme.find(t => `teilnahme:${t.record_id}` === seg.rowIds[0]);
                if (rec) crud.teilnahme.openDetail(rec);
              } }}
            />
            <WorkList
              title={tx('Zuletzt abgestimmt')}
              icon={<IconUserPlus size={16} />}
              items={newest.map(t => ({
                id: t.record_id,
                title: `${t.fields.vorname ?? ''} ${t.fields.nachname ?? ''}`.trim(),
                secondLine: (
                  <span className="text-muted-foreground">
                    {t.fields.stimmlage?.label}{t.createdat ? ` · ${format(new Date(t.createdat), 'dd.MM. HH:mm')}` : ''}
                  </span>
                ),
              }))}
              onItemClick={id => {
                const t = teilnahme.find(x => x.record_id === id);
                if (t) crud.teilnahme.openDetail(t);
              }}
              empty={{ text: tx('Noch hat niemand abgestimmt — teile den Link mit dem Chor.') }}
            />
            <section className="flex flex-col items-center gap-3 overflow-hidden rounded-[27px] bg-card px-6 py-5 text-center shadow-lg">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{tx('Link zur Abstimmung')}</h2>
              <RepertoireAbstimmungQr size={160} title={tx('QR-Code zur Abstimmung')} />
            </section>
          </>
        }
      />
      {crud.surfaces}
    </div>
  );
}
