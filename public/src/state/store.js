/** Общее состояние приложения (то, что нужно нескольким страницам). */
import { local, session } from '../services/storage.js';
import { LANG } from '../utils/lang.js';

const S = {
  lang: LANG[local.get('cb_lang')] ? local.get('cb_lang') : 'python',
  xp: 0,
  langs: null,        // доступность компиляторов на сервере
  presets: [],
  topic: null,        // последняя открытая тема Академии (для «назад к теме»)
  battle: session.get('cb_session'), // {role, code, playerId?, hostKey?}
  drafts: session.get('cb_drafts') || {},
  lastPush: {},       // последние push-события дуэли (matched), чтобы страница битвы их не пропустила
};

export function setLang(l) {
  if (!LANG[l]) return;
  S.lang = l;
  local.set('cb_lang', l);
  document.dispatchEvent(new CustomEvent('cb:lang', { detail: l }));
}
export function setBattle(b) {
  S.battle = b;
  if (b) session.set('cb_session', b); else session.del('cb_session');
}
export function saveDrafts() {
  const keys = Object.keys(S.drafts);
  if (keys.length > 60) delete S.drafts[keys[0]];
  session.set('cb_drafts', S.drafts);
}
export function setXp(xp) {
  S.xp = xp;
  document.dispatchEvent(new CustomEvent('cb:xp', { detail: xp }));
}

export default S;
