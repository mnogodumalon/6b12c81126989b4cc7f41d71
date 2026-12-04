import type { Stueckliste, Antworten } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface StuecklisteDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Stueckliste;
  /** 1:N „Antworten" (stueck): VOLLE Liste — der Block filtert auf diesen Record. */
  antwortenList: Antworten[];
  /** Zeilen-Klick → overlay.push auf das Antworten-Detail (nie der Edit-Dialog). */
  onOpenAntworten: (record: Antworten) => void;
  /** Kontextuelles „+": öffnet den Antworten-Dialog mit diesem Record vorgesetzt. */
  onAddAntworten?: () => void;
}

export function StuecklisteDetails({
  record,
  antwortenList,
  onOpenAntworten,
  onAddAntworten,
}: StuecklisteDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('stueckliste', 'titel')} value={record.fields.titel} format="text" />
        <RecordField label={fieldLabel('stueckliste', 'komponist')} value={record.fields.komponist} format="text" />
        <RecordField label={fieldLabel('stueckliste', 'epoche')} value={record.fields.epoche} format="pill" />
        <RecordField label={fieldLabel('stueckliste', 'schwierigkeit')} value={record.fields.schwierigkeit} format="pill" />
      </RecordSection>

      <SatelliteSection
        title={appLabel('antworten')}
        items={antwortenList.filter(r => extractRecordId(r.fields.stueck) === record.record_id)}
        map={r => ({ name: displayNameOf('antworten', r.fields as Record<string, unknown>) || appLabel('antworten'), meta: undefined })}
        onOpen={onOpenAntworten}
        onAdd={onAddAntworten}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.STUECKLISTE} recordId={record.record_id} readOnly={!perms.canWrite('stueckliste')} />
    </>
  );
}
