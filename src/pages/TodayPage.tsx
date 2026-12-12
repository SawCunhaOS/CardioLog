import { useState } from 'react';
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
  const { saveReading } = useStore();
  const { t } = useI18n();
  const [formKey, setFormKey] = useState(0);
  const [message, setMessage] = useState('');
  const finish = (msg: string) => { setMessage(msg); setFormKey((k) => k + 1); };

  return (
    <>
      <h1 className="visually-hidden">{t.today.title}</h1>
      <InstallBanner />
      <BirthBanner />
      <div className="today">
        <MeasureFlow key={formKey} message={message}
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
