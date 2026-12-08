/** Панель организатора групповой битвы: код комнаты, live-лидерборд, лента событий, аналитика. */
import { esc, show, $ } from '../../utils/dom.js';
import { langBadge, TYPE_LABEL } from '../../utils/lang.js';

export const HostDashboardTemplate = () => `
  <section id="view-host" class="hidden-i w-full max-w-6xl mx-auto">
    <div class="grid lg:grid-cols-[1fr_340px] gap-4">
      <div class="space-y-4">
        <div class="panel glow-blue p-5 flex flex-wrap items-center gap-5 justify-between">
          <div>
            <div class="text-xs text-cyan-500 tracking-widest">КОД КОМНАТЫ</div>
            <div id="host-code" class="text-5xl sm:text-6xl font-extrabold tracking-[.25em] text-glow-green text-emerald-400">-----</div>
            <div class="text-xs text-cyan-500 mt-1">или ссылка: <span id="host-link" class="text-cyan-300 select-all"></span></div>
          </div>
          <div class="text-right">
            <div id="host-preset-name" class="text-pink-300 font-bold tracking-widest"></div>
            <div id="host-lang" class="text-xs mt-1"></div>
            <div id="host-plan" class="flex gap-1 justify-end my-2"></div>
            <div class="text-3xl font-bold mono" id="host-timer">--:--</div>
          </div>
          <div class="flex flex-col gap-2">
            <button id="host-start" class="btn btn-primary text-base px-6 py-3" data-host="start"><i class="fa-solid fa-rocket"></i> Старт</button>
            <button id="host-end" class="btn btn-pink hidden-i" data-host="end"><i class="fa-solid fa-flag-checkered"></i> Завершить</button>
          </div>
        </div>
        <div class="panel p-5">
          <h3 class="text-xs uppercase tracking-widest text-cyan-400 mb-3 flex justify-between"><span><i class="fa-solid fa-ranking-star mr-2 text-emerald-400"></i>Live-лидерборд</span><span id="host-count" class="text-cyan-600">0 участников</span></h3>
          <div id="host-board" class="space-y-1.5"></div>
        </div>
        <div id="host-analytics-wrap" class="panel p-5 hidden-i">
          <h3 class="text-xs uppercase tracking-widest text-cyan-400 mb-1"><i class="fa-solid fa-microscope mr-2 text-pink-400"></i>Аналитика для преподавателя</h3>
          <p class="text-[11px] text-cyan-600 mb-3">Где группа «застряла» и какие ошибки делала чаще всего — готовая тема для разбора на следующей паре.</p>
          <div class="overflow-x-auto"><table class="w-full text-xs" id="host-analytics"></table></div>
        </div>
      </div>
      <div class="panel p-4 h-fit lg:sticky lg:top-4">
        <h3 class="text-xs uppercase tracking-widest text-cyan-400 mb-3"><i class="fa-solid fa-satellite-dish mr-2 text-emerald-400"></i>Лента событий</h3>
        <div id="host-feed" class="space-y-1.5 text-xs max-h-[70vh] overflow-y-auto"></div>
      </div>
    </div>
  </section>`;

export function renderHostHeader(room) {
  $('host-code').textContent = room.code;
  $('host-link').textContent = `${location.origin}/join/${room.code}`;
  $('host-preset-name').textContent = room.preset.name;
  $('host-lang').innerHTML = langBadge(room.lang);
  $('host-plan').innerHTML = room.taskTypes.map((t) => `<span class="pip ${t}" title="${TYPE_LABEL[t]}"></span>`).join('');
  show('host-start', room.state === 'lobby');
  show('host-end', room.state === 'running');
}

export function addFeed(item) {
  const colors = { ok: 'text-emerald-300', join: 'text-cyan-300', start: 'text-amber-300', end: 'text-pink-300', finish: 'text-amber-300', skip: 'text-cyan-600' };
  const time = new Date(item.at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const el = document.createElement('div');
  el.className = `pop ${colors[item.kind] || 'text-cyan-400'} border-l-2 border-cyan-800 pl-2`;
  el.innerHTML = `<span class="text-cyan-700">${time}</span> ${esc(item.text)}`;
  $('host-feed').prepend(el);
  while ($('host-feed').children.length > 60) $('host-feed').lastChild.remove();
}

export function renderHostBoard(room, rows) {
  $('host-count').textContent = `${rows.length} участник(ов)`;
  if (!rows.length) {
    $('host-board').innerHTML = `<div class="text-center text-cyan-700 py-8">Участники появятся здесь.<br>Студенты открывают Арену → «Войти по коду» и вводят <b class="text-emerald-400">${esc(room.code)}</b></div>`;
    return;
  }
  const types = room.taskTypes;
  $('host-board').innerHTML = rows.map((r, i) => `
    <div class="flex items-center gap-3 p-2 rounded-lg ${i === 0 && r.score ? 'bg-emerald-950/40 border border-emerald-500/30' : 'bg-gray-950/50 border border-transparent'}">
      <b class="w-8 text-center ${i < 3 ? 'text-amber-400' : 'text-cyan-600'}">${i < 3 && r.score ? ['🥇', '🥈', '🥉'][i] : '#' + (i + 1)}</b>
      <span class="w-2 h-2 rounded-full ${r.online ? 'bg-emerald-400' : 'bg-gray-600'}"></span>
      <span class="flex-grow truncate text-cyan-100">${esc(r.name)} ${r.finished ? '<span class="text-amber-400 text-xs">🏁</span>' : ''}</span>
      <span class="hidden sm:flex gap-0.5">${types.map((t, k) => `<span class="pip ${t} ${k < r.progress ? 'done' : ''} ${k === r.progress && !r.finished && room.state === 'running' ? 'cur' : ''}" style="width:14px"></span>`).join('')}</span>
      <span class="w-14 text-right text-xs text-cyan-500">${r.solved}/${r.total}</span>
      <b class="w-16 text-right text-emerald-400">${r.score}</b>
    </div>`).join('');
}

export function renderAnalytics(an) {
  show('host-analytics-wrap', true);
  const worst = an.filter((a) => a.attempted).sort((a, b) => a.solved / a.attempted - b.solved / b.attempted)[0];
  $('host-analytics').innerHTML = `
    <thead class="text-cyan-500 text-[11px] uppercase"><tr class="border-b border-cyan-900">
      <th class="text-left py-1.5">#</th><th class="text-left">Тип</th><th class="text-left">Задание</th><th>Решили</th><th>Ср. время</th><th>Неверных</th><th>Подсказок</th><th class="text-left">Частые ошибки</th></tr></thead>
    <tbody>${an.map((a) => {
      const errs = Object.entries(a.errors).sort((x, y) => y[1] - x[1]).slice(0, 2).map(([k, v]) => `<span class="chip t-debug mr-1">${esc(({ WrongAnswer: 'Неверный ответ', Timeout: 'Не успел' })[k] || k)} ×${v}</span>`).join('');
      const pct = a.attempted ? Math.round(100 * a.solved / a.attempted) : 0;
      const hot = worst && worst.id === a.id && pct < 100;
      return `<tr class="border-b border-cyan-950 ${hot ? 'bg-pink-950/30' : ''}">
        <td class="py-1.5 text-cyan-600">${a.n}</td><td><span class="chip t-${a.type}">${TYPE_LABEL[a.type]}</span></td>
        <td class="text-cyan-200 max-w-[220px] truncate" title="${esc(a.title)}">${esc(a.title)} ${hot ? '<span class="text-pink-400">🔥 разобрать</span>' : ''}</td>
        <td class="text-center"><b class="${pct >= 70 ? 'text-emerald-400' : pct >= 40 ? 'text-amber-400' : 'text-pink-400'}">${a.solved}/${a.attempted}</b></td>
        <td class="text-center text-cyan-300">${a.avgSec != null ? a.avgSec + 'с' : '—'}</td><td class="text-center text-cyan-300">${a.wrong}</td><td class="text-center text-cyan-300">${a.hints}</td>
        <td>${errs || '<span class="text-cyan-800">—</span>'}</td></tr>`;
    }).join('')}</tbody>`;
}
