import type { Antworten, Teilnahme, Stueckliste } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface AntwortenDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Antworten;
  /** N:1-Ziel „Teilnahme": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  teilnahmeList: Teilnahme[];
  /** Klick auf die Teilnahme-Relation → overlay.push auf dessen Detail. */
  onOpenTeilnahme?: (record: Teilnahme) => void;
  /** N:1-Ziel „Stueckliste": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  stuecklisteList: Stueckliste[];
  /** Klick auf die Stueckliste-Relation → overlay.push auf dessen Detail. */
  onOpenStueckliste?: (record: Stueckliste) => void;
}

export function AntwortenDetails({
  record,
  teilnahmeList,
  onOpenTeilnahme,
  stuecklisteList,
  onOpenStueckliste,
}: AntwortenDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const personTarget = teilnahmeList.find(r => r.record_id === extractRecordId(record.fields.person));
  const stueckTarget = stuecklisteList.find(r => r.record_id === extractRecordId(record.fields.stueck));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('antworten', 'antwort')} value={record.fields.antwort} format="pill" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={2}>
        <RecordRelation
          label={fieldLabel('antworten', 'person')}
          name={personTarget ? (displayNameOf('teilnahme', personTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[personTarget?.fields.nachname].filter(Boolean).join(' · ') || undefined}
          onClick={personTarget && onOpenTeilnahme ? () => onOpenTeilnahme!(personTarget!) : undefined}
        />
        <RecordRelation
          label={fieldLabel('antworten', 'stueck')}
          name={stueckTarget ? (displayNameOf('stueckliste', stueckTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[stueckTarget?.fields.komponist].filter(Boolean).join(' · ') || undefined}
          onClick={stueckTarget && onOpenStueckliste ? () => onOpenStueckliste!(stueckTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.ANTWORTEN} recordId={record.record_id} readOnly={!perms.canWrite('antworten')} />
    </>
  );
}
