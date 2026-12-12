import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useStore } from '@/app/store';
import { InstallBanner } from '@/features/install/InstallBanner';
import { BirthBanner } from '@/features/profiles/BirthBanner';
import { MeasureFlow } from '@/features/readings/MeasureFlow';
import { DayOrganiser } from '@/features/today/DayOrganiser';
import { ReferenceCard } from '@/features/today/ReferenceCard';
import { MrpaCard } from '@/features/mrpa/MrpaCard';
import { TodayDoses } from '@/features/meds/TodayDoses';
import { useI18n } from '@/shared/i18n';

/** Daily use: register a reading, see the three shifts of the day and the reference for the age. */
export function TodayPage() {
  const { profile, saveReading } = useStore();
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();
  const editId = params.get('editar');
  const editing = profile.records.find((r) => r.id === editId) ?? null;
  const [formKey, setFormKey] = useState(0);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!editing) return;
    document.getElementById('formTitle')?.scrollIntoView({ block: 'start' });
    document.getElementById('fSys')?.focus({ preventScroll: true });
  }, [editing]);

  const finish = (msg: string) => { setMessage(msg); setParams({}, { replace: true }); setFormKey((k) => k + 1); };

  return (
    <>
      <h1 className="visually-hidden">{t.today.title}</h1>
      <InstallBanner />
      <BirthBanner />
      <div className="today">
        <MeasureFlow key={`${editId ?? 'novo'}-${formKey}`} editing={editing} message={message}
          onSave={(r) => finish(saveReading(r))} onCancel={() => finish('')} />
        <div className="today__side">
          <DayOrganiser />
          <TodayDoses />
          <ReferenceCard />
          <MrpaCard />
        </div>
      </div>
    </>
  );
}
