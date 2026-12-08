/** Экран «VS» перед дуэлью с отсчётом 3-2-1-FIGHT. */
import sound from '../services/sound.js';
import { $, esc, show } from '../utils/dom.js';
import { langBadge } from '../utils/lang.js';

let timer = null;

/** me/op — строки лидерборда; startsAt — время старта по часам сервера; now() — текущее серверное время. */
export function showVersus({ me, op, room, now }) {
  $('vs-me').textContent = me.name; $('vs-me-ava').textContent = (me.name || '?')[0].toUpperCase();
  $('vs-op').textContent = op.name;
  $('vs-op-ava').innerHTML = op.bot ? '<i class="fa-solid fa-robot"></i>' : esc((op.name || '?')[0].toUpperCase());
  $('vs-op-kind').textContent = op.bot ? 'тренировочный бот' : 'соперник';
  $('vs-lang').innerHTML = `${langBadge(room.lang)} · ${esc(room.preset.name)}`;
  const vs = $('screen-vs');
  show(vs, false); void vs.offsetWidth; show(vs, true);
  sound('boss');
  clearInterval(timer);
  let last = null;
  const tick = () => {
    const left = Math.ceil(((room.startsAt || now()) - now()) / 1000);
    const txt = left > 0 ? String(left) : 'FIGHT!';
    if (txt !== last) { last = txt; $('vs-count').textContent = txt; sound(left > 0 ? 'beep' : 'go'); }
    if (left <= -2) hideVersus();
  };
  tick();
  timer = setInterval(tick, 200);
}

export function hideVersus() { clearInterval(timer); show('screen-vs', false); }
export const versusOpen = () => !$('screen-vs').classList.contains('hidden-i');
