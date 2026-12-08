/**
 * Необычный вход: «загрузка системы» в стиле терминала.
 * Проверяет компиляторы на сервере и узнаёт агента по аккаунту.
 * Показывается один раз за сессию браузера (Enter / Esc / клик — пропустить).
 */
import auth from '../services/auth.js';
import api from '../services/api.js';
import sound from '../services/sound.js';
import { $, esc, show, sleep } from '../utils/dom.js';
import { LANG } from '../utils/lang.js';
import { loadLanguages } from './LangPicker.js';

const LOGO = String.raw`  ___ ___  ___  ___ ___   _ _____ _____ _    ___
 / __/ _ \|   \| __| _ ) /_\_   _|_   _| |  | __|
| (_| (_) | |) | _|| _ \/ _ \| |   | | | |__| _|
 \___\___/|___/|___|___/_/ \_\_|   |_| |____|___|`;

let skip = false;

async function line(html, speed) {
  const el = document.createElement('div');
  el.className = 'boot-line';
  $('boot-body').appendChild(el);
  if (skip || !speed) { el.innerHTML = html; return; }
  const parts = html.split(/(<[^>]+>)/);
  let out = '';
  for (const part of parts) {
    if (part.startsWith('<')) { out += part; continue; }
    for (const ch of part) { out += ch; el.innerHTML = out; if (!skip) await sleep(speed); }
  }
  el.innerHTML = html;
}

export async function runBoot() {
  skip = false;
  show('screen-boot', true);
  const body = $('boot-body');
  body.innerHTML = '';
  const logo = document.createElement('div');
  logo.className = 'boot-logo';
  logo.textContent = LOGO;
  body.appendChild(logo);
  const onKey = (e) => { if (['Enter', 'Escape', ' '].includes(e.key)) skip = true; };
  const onClick = () => { skip = true; };
  document.addEventListener('keydown', onKey);
  $('screen-boot').addEventListener('click', onClick);

  const sp = 7;
  await line('<span class="boot-dim">CODEBATTLE OS v3.0 // Learn. Code. Compete.</span>', sp);
  await line('<span class="boot-ok">[ OK ]</span> Академия: 20 тем × 3 языка ............ загружено', sp);
  const langs = await loadLanguages();
  for (const l of ['python', 'cpp', 'java']) {
    const info = langs && langs.find((x) => x.key === l);
    const ok = info ? info.available : true;
    await line(`${ok ? '<span class="boot-ok">[ OK ]</span>' : '<span class="boot-warn">[WARN]</span>'} Компилятор ${esc((LANG[l].name + ' ').padEnd(8, '.'))}.................. ${ok ? 'online' : 'не установлен'}`, sp);
  }
  let stats = null;
  try { stats = await Promise.race([api.call('duel_stats'), sleep(1200).then(() => null)]); } catch { /* */ }
  const waiting = stats ? Object.values(stats.waiting).reduce((a, b) => a + b, 0) : 0;
  await line(`<span class="boot-ok">[ OK ]</span> Арена 1×1: матчмейкинг ........... ${waiting ? `<span class="boot-warn">${waiting} ищут соперника</span>` : 'готова'}`, sp);
  await auth.ready();
  if (auth.user) {
    await line(`<span class="boot-ok">[ OK ]</span> Агент опознан: <b style="color:#fff">${esc(auth.user.name)}</b> (${esc(auth.user.email)})`, sp);
    await line(`<span class="boot-ok">&gt;</span> Доступ разрешён. Добро пожаловать.`, sp);
  } else {
    await line('<span class="boot-warn">[AUTH]</span> Агент не опознан ............... требуется вход по email', sp);
    await line('<span class="boot-ok">&gt;</span> Открываю терминал авторизации…', sp);
  }
  sound('start');
  await sleep(skip ? 150 : 550);
  document.removeEventListener('keydown', onKey);
  $('screen-boot').removeEventListener('click', onClick);
  $('boot-term').classList.add('boot-out');
  await sleep(500);
  $('boot-term').classList.remove('boot-out');
  show('screen-boot', false);
}
