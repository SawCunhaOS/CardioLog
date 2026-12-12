import { NavLink } from 'react-router';
import { useStore } from '@/app/store';
import { useFilters } from '@/features/history/useFilters';
import { ProfileSwitcher } from '@/features/profiles/ProfileSwitcher';
import { LANGS, useI18n, type Lang } from '@/shared/i18n';
import { Icon } from '@/shared/ui/Icon';

interface Props { onProfiles: () => void; onReminders: () => void }

const LANG_CODE: Record<Lang, string> = { 'pt-BR': 'PT', en: 'EN', es: 'ES' };

/** Wordmark, profile and quick settings; the section tabs become a bottom bar on phones. */
export function TopBar({ onProfiles, onReminders }: Props) {
  const { readOnly, mode, toggleMode } = useStore();
  const { t, lang, setLang } = useI18n();
  const { search } = useFilters();
  const dark = mode === 'dark';
  return (
    <header className="bar">
      <div className="container bar__in">
        <a className="wordmark" href="./" aria-label={t.nav.home}><img src="./icon.svg" alt="" width="28" height="28" /><span>Cuidado Todo Dia<small className="wordmark__slogan">{t.slogan}</small></span></a>
        <ProfileSwitcher onManage={onProfiles} />
        <div className="bar__actions">
          {!readOnly && (
            <button className="btn btn--quiet" type="button" onClick={onReminders}>
              <Icon name="bell" /><span className="bar__label">{t.top.reminders}</span>
            </button>
          )}
          <button className="btn btn--quiet" type="button" aria-pressed={dark} onClick={toggleMode}>
            <Icon name={dark ? 'sun' : 'moon'} /><span className="bar__label">{dark ? t.top.light : t.top.dark}</span>
          </button>
          {/* the native select stays on top (transparent), so it opens the platform's own list */}
          <span className="langpick">
            <Icon name="globe" /><span aria-hidden="true">{LANG_CODE[lang]}</span>
            <label className="visually-hidden" htmlFor="langSelect">{t.top.language}</label>
            <select id="langSelect" value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
              {(Object.keys(LANGS) as Lang[]).map((l) => <option key={l} value={l} lang={LANGS[l].locale}>{LANGS[l].langName}</option>)}
            </select>
          </span>
        </div>
      </div>
      {!readOnly && (
        <nav className="container tabs" aria-label={t.nav.sections}>
          <NavLink to="/" end><Icon name="today" /><span>{t.nav.today}</span></NavLink>
          <NavLink to="/medicamentos"><Icon name="pill" /><span>{t.nav.meds}</span></NavLink>
          {/* filters travel between History and Export, which share the same filtered set */}
          <NavLink to={{ pathname: '/historico', search }}><Icon name="history" /><span>{t.nav.history}</span></NavLink>
          <NavLink to={{ pathname: '/relatorio', search }}><Icon name="report" /><span>{t.nav.report}</span></NavLink>
          <NavLink to={{ pathname: '/exportar', search }}><Icon name="export" /><span>{t.nav.export}</span></NavLink>
        </nav>
      )}
    </header>
  );
}
