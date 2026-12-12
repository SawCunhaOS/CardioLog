import { ageOf, classifyPA, schemeFor } from '@/shared/lib/clinical';
import { ageText, type I18n } from '@/shared/i18n';
import { byTurno, inReferenceShare, stats, type Profile, type Reading } from '@/shared/lib/readings';

export function whatsText(p: Profile, rs: Reading[], period: string, { t, f }: I18n): string {
  const s = stats(rs), age = ageOf(p.birth), sc = schemeFor(age), last = rs[rs.length - 1], w = t.whatsapp;
  const share = !age || age.years >= 13 ? inReferenceShare(rs, sc) : null;
  const lines = [
    `*Cuidado Todo Dia: ${p.name}*${age ? ` (${ageText(t, age)})` : ''}`, w.period(period, s.n), '',
    w.average(`${s.sys}/${s.dia}`, t.classes[classifyPA(sc, s.sys!, s.dia!).key]), s.bpm ? w.bpm(s.bpm) : '', w.map(s.pam!), share != null ? w.inRef(share) : '', '', w.byShift,
    ...byTurno(rs).filter((x) => x.n).map((x) => `${t.turnos[x.k]}: ${x.sys}/${x.dia}${x.bpm ? `, ${x.bpm} BPM` : ''} (${x.n})`), '',
    w.last(`${last.sys}/${last.dia}${last.bpm ? `, ${last.bpm} BPM` : ''}`, f.dateTime(last.dt)), '', w.disclaimer,
  ];
  return lines.filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n');
}

const isMobile = () => {
  const nav = navigator as Navigator & { userAgentData?: { mobile: boolean } };
  return nav.userAgentData?.mobile ?? /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
};

/**
 * Phones: wa.me hands the text to the WhatsApp app. Computers: WhatsApp Web directly, because
 * wa.me there redirects to whatsapp:// (the desktop app), which fails when it is not installed.
 */
export const waURL = (text: string, mobile = isMobile()) =>
  (mobile ? 'https://wa.me/?text=' : 'https://web.whatsapp.com/send?text=') + encodeURIComponent(text);
