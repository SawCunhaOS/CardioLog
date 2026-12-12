import { useStore } from '@/app/store';
import { ageText, useI18n } from '@/shared/i18n';
import { Icon } from '@/shared/ui/Icon';

export function ProfileSwitcher({ onManage }: { onManage: () => void }) {
  const { state, profile, age, readOnly, selectProfile } = useStore();
  const { t } = useI18n();
  return (
    <div className="profile">
      <label className="visually-hidden" htmlFor="profileSelect">{t.top.activeProfile}</label>
      <select id="profileSelect" name="profile" value={profile.id} disabled={readOnly} onChange={(e) => selectProfile(e.target.value)}>
        {state.profiles.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
      <span className="profile__age">{age ? ageText(t, age) : t.top.ageUnknown}</span>
      {!readOnly && (
        <button className="btn btn--quiet" type="button" onClick={onManage}>
          <Icon name="users" /><span className="bar__label">{t.top.profiles}</span>
        </button>
      )}
    </div>
  );
}
