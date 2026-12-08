import { esc } from '../utils/dom.js';

/** Всплывающее уведомление в углу экрана. kind: ok | err | info */
export function toast(msg, kind = 'ok') {
  const colors = { ok: 'border-emerald-400 text-emerald-300', err: 'border-pink-500 text-pink-300', info: 'border-cyan-400 text-cyan-300' };
  const el = document.createElement('div');
  el.className = `toast bg-gray-950 border ${colors[kind] || colors.info} pop`;
  el.innerHTML = esc(msg);
  document.body.appendChild(el);
  setTimeout(() => { el.style.transition = 'opacity .3s'; el.style.opacity = '0'; setTimeout(() => el.remove(), 300); }, 3200);
}
