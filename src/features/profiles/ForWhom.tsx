import { useStore } from '@/app/store';
import { useI18n } from '@/shared/i18n';

/** With more than one profile, an entry form says whose it is, so a carer never logs for the wrong person. */
export function ForWhom() {
  const { profile, state } = useStore();
  const { t } = useI18n();
  return state.profiles.length > 1 ? <p className="entry__who">{t.profiles.forWhom(profile.name)}</p> : null;
}
