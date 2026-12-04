import type { Antworten } from './app';

export type EnrichedAntworten = Antworten & {
  personName: string;
  stueckName: string;
};
