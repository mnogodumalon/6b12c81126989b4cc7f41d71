/**
 * useRepertoireAbstimmungPage — the workings of the public page „repertoire-abstimmung“, generated from the plan.
 *
 * Alle Sänger öffnen denselben Link, tragen Vorname, Nachname und Stimmlage ein und antworten für jedes Stück der aktuellen Stückliste mit Ja, Nein oder Wenn nötig. Die Seite zeigt je Stück die Anzahl der Ja-Antworten, aber nie, wer geantwortet hat. Alle Beschriftungen sind deutsch.
 *
 * A surface draws what this returns and nothing else: it loads no config, makes no port,
 * reads no link and sends nothing itself.
 *
 *   const page = useRepertoireAbstimmungPage();
 *   switch (page.state) { case 'open': …; case 'sent': …; case 'closed': …; … }
 *
 * States: loading · unavailable (not published, or it could not be read — `retry`) ·
 * missing-link (opened without its record) · empty (nothing to answer yet) · open (the
 * visitor answers) · sent (this device has answered) · closed (the result).
 */
import { useMemo } from 'react';
import { fieldText, useOptionVote, VOTES, type JourneyRecord, type OptionVoteView } from '@/lib/journey';
import { usePublicPage, type PublicPageBase } from '@/lib/journey/usePublicPage';

export const RepertoireAbstimmungSlug = 'repertoire-abstimmung';

export type RepertoireAbstimmungState = 'loading' | 'unavailable' | 'missing-link' | 'empty' | 'open' | 'sent' | 'closed';
export type RepertoireAbstimmungFactKey = never;

export interface RepertoireAbstimmungFact {
  key: RepertoireAbstimmungFactKey;
  /** the field's label in the structure */
  label: string;
  /** the value as text (dates and choices formatted); never empty — an empty field is no fact */
  text: string;
}

export interface RepertoireAbstimmungPage {
  state: RepertoireAbstimmungState;
  /** the link record's name, else the page's own title */
  heading: string;
  /** the page's sentence under the heading (the owner's words, Seitenverwaltung) */
  lead: string;
  /** what the page says about its link record, in the plan's order; only filled fields */
  facts: RepertoireAbstimmungFact[];
  fact(key: RepertoireAbstimmungFactKey): string;
  /** the link record, once read */
  record: JourneyRecord | null;
  /** the vote: options, everybody's answers, the visitor's input and send, what this device sent */
  vote: OptionVoteView;
  retry(): void;
  base: PublicPageBase;
}

const FACTS: Array<{ key: RepertoireAbstimmungFactKey; label: string }> = [];

export function useRepertoireAbstimmungPage(): RepertoireAbstimmungPage {
  const base = usePublicPage(RepertoireAbstimmungSlug);
  const vote = useOptionVote({ port: base.port, vote: VOTES[RepertoireAbstimmungSlug], parentId: base.linkedId, draftKey: RepertoireAbstimmungSlug });
  const record = vote.parent;
  const facts = useMemo(
    () => (record ? FACTS.map(f => ({ ...f, text: fieldText(record, f.key) })).filter(f => f.text) : []),
    [record],
  );
  const state: RepertoireAbstimmungState = base.status === 'loading' ? 'loading'
    : base.status === 'unavailable' ? 'unavailable'
      : base.status === 'missing-link' ? 'missing-link'
        : vote.status === 'loading' ? 'loading'
          : vote.status === 'error' ? 'unavailable'
            : vote.status === 'empty' ? 'empty'
              : vote.status === 'closed' ? 'closed'
                : vote.status === 'done' ? 'sent' : 'open';
  return {
    state,
    heading: base.title,
    lead: base.description,
    facts,
    fact: key => facts.find(f => f.key === key)?.text ?? '',
    record,
    vote,
    retry: vote.reload,
    base,
  };
}
