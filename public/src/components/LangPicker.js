/** Окно выбора языка программирования (Python / C++ / Java). */
import api from '../services/api.js';
import S, { setLang } from '../state/store.js';
import { $, esc, show, sleep } from '../utils/dom.js';
import { LANG } from '../utils/lang.js';
import { toast } from './Toast.js';
import sound from '../services/sound.js';

export async function loadLanguages() {
  if (S.langs) return S.langs;
  try { S.langs = await Promise.race([api.call('languages'), sleep(2500).then(() => null)]); } catch { S.langs = null; }
  return S.langs;
}
export const langAvailable = (l) => !S.langs || !!(S.langs.find((x) => x.key === l) || {}).available;

let then = null;

export async function openLangPicker({ kicker = 'язык программирования', title = 'Выбери язык', onPick } = {}) {
  then = onPick || null;
  $('lang-kicker').textContent = kicker;
  $('lang-title').textContent = title;
  await loadLanguages();
  $('lang-grid').innerHTML = Object.entries(LANG).map(([k, l]) => {
    const ok = langAvailable(k);
    const info = S.langs && S.langs.find((x) => x.key === k);
    return `<div class="lang-card ${k === S.lang ? 'current' : ''} ${ok ? '' : 'off'}" data-lang="${k}" tabindex="0" role="button">
      ${k === S.lang ? '<span class="ribbon cb-tag text-cyan-300">текущий</span>' : ''}
      <div class="big ${l.cls}">${l.icon}</div>
      <h3>${l.name}</h3>
      <div class="note">${ok ? esc(l.note) : `<span class="text-pink-300">Не установлен на сервере. ${esc(info && info.hint || '')}</span>`}</div>
      <pre>${esc(l.sample)}</pre>
    </div>`;
  }).join('');
  show('lang-overlay', true);
}

export function closeLangPicker() { show('lang-overlay', false); then = null; }

export function initLangPicker() {
  const ov = $('lang-overlay');
  ov.addEventListener('click', (e) => {
    if (e.target === ov || e.target.closest('[data-close-lang]')) return closeLangPicker();
    const card = e.target.closest('.lang-card');
    if (card) pick(card.dataset.lang);
  });
  ov.addEventListener('keydown', (e) => { const c = e.target.closest('.lang-card'); if (c && e.key === 'Enter') pick(c.dataset.lang); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLangPicker(); });
}

function pick(l) {
  if (!langAvailable(l)) return toast(`${LANG[l].name} не установлен на сервере`, 'err');
  sound('click');
  const cb = then;
  closeLangPicker();
  setLang(l);
  if (cb) cb(l);
}
