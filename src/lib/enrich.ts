import type { EnrichedAntworten } from '@/types/enriched';
import type { Antworten, Stueckliste, Teilnahme } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import { displayPart } from '@/lib/journey/rules';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => displayPart(r.fields[f])).filter(Boolean).join(' ').trim();
}

interface AntwortenMaps {
  teilnahmeMap: Map<string, Teilnahme>;
  stuecklisteMap: Map<string, Stueckliste>;
}

export function enrichAntworten(
  antworten: Antworten[],
  maps: AntwortenMaps
): EnrichedAntworten[] {
  return antworten.map(r => ({
    ...r,
    personName: resolveDisplay(r.fields.person, maps.teilnahmeMap, 'vorname', 'nachname'),
    stueckName: resolveDisplay(r.fields.stueck, maps.stuecklisteMap, 'titel'),
  }));
}
