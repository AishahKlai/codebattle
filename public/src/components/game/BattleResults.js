/** Итоги битвы / дуэли: баннер ПОБЕДА/ПОРАЖЕНИЕ, разбор по заданиям, таблица комнаты. */
import { $, esc, show } from '../../utils/dom.js';
import { TYPE_LABEL } from '../../utils/lang.js';

export const BattleResultsTemplate = () => `
  <section id="view-results" class="hidden-i w-full max-w-4xl mx-auto">
    <div class="panel glow-green p-6 sm:p-8 mb-4 text-center">
      <div class="inline-block p-4 rounded-full bg-emerald-500/10 border border-emerald-500/30 mb-3 text-emerald-400 text-3xl glow-green"><i class="fa-solid fa-shield-halved"></i></div>
      <div id="res-banner" class="result-banner hidden-i"></div>
      <h2 id="res-title" class="text-3xl font-extrabold tracking-wider text-glow-green mb-1">СЕССИЯ ЗАВЕРШЕНА</h2>
      <p id="res-reason" class="text-cyan-400 text-sm mb-5"></p>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-left">
        <div class="bg-gray-950 border border-cyan-900 rounded-lg p-3"><div class="text-[11px] text-cyan-500">СЧЁТ</div><div id="res-score" class="text-2xl font-bold text-emerald-400"></div></div>
        <div class="bg-gray-950 border border-cyan-900 rounded-lg p-3"><div class="text-[11px] text-cyan-500">МЕСТО</div><div id="res-place" class="text-2xl font-bold text-cyan-200"></div></div>
        <div class="bg-gray-950 border border-cyan-900 rounded-lg p-3"><div class="text-[11px] text-cyan-500">РЕШЕНО</div><div id="res-solved" class="text-2xl font-bold text-cyan-200"></div></div>
        <div class="bg-gray-950 border border-cyan-900 rounded-lg p-3"><div class="text-[11px] text-cyan-500">РАНГ</div><div id="res-rank" class="text-sm font-bold text-pink-400 uppercase mt-1.5"></div></div>
      </div>
    </div>
    <div class="grid md:grid-cols-2 gap-4">
      <div class="panel p-5"><h3 class="text-xs uppercase tracking-widest text-cyan-400 mb-3"><i class="fa-solid fa-list-check mr-2 text-emerald-400"></i>Разбор по заданиям</h3><div id="res-tasks" class="space-y-1 text-xs"></div></div>
      <div class="panel p-5"><h3 class="text-xs uppercase tracking-widest text-cyan-400 mb-3"><i class="fa-solid fa-ranking-star mr-2 text-emerald-400"></i>Итоги комнаты</h3>
        <div id="res-board" class="space-y-1 text-xs mb-4"></div>
        <div class="flex gap-2 flex-wrap">
          <a href="/arena" data-link class="btn btn-ghost flex-1"><i class="fa-solid fa-rotate-right"></i> В Арену</a>
          <button id="res-again" class="btn btn-pink flex-1 hidden-i" data-res="again"><i class="fa-solid fa-khanda"></i> Новый соперник</button>
          <a href="/profile" data-link class="btn btn-primary flex-1"><i class="fa-solid fa-id-card"></i> Профиль</a>
        </div>
      </div>
    </div>
  </section>`;

const REASONS = {
  done: 'Вы прошли все задания! Таблица обновляется, пока остальные доигрывают.',
  time: 'Время битвы вышло.', host: 'Организатор завершил битву.', 'all-done': 'Все участники прошли задания.',
  finished: 'Битва завершена.', left: 'Сессия закрыта.',
};

export function renderResultsSummary(r, reason, isDuel, myId) {
  $('res-reason').textContent = REASONS[reason] || REASONS.finished;
  show('res-again', isDuel);
  $('res-title').textContent = isDuel ? 'ДУЭЛЬ' : 'СЕССИЯ ЗАВЕРШЕНА';
  const place = r.rows.findIndex((x) => x.id === myId) + 1;
  const solved = r.tasks.filter((t) => t.status === 'solved').length;
  $('res-score').textContent = `${r.score}`;
  $('res-place').textContent = `${place} / ${r.rows.length}`;
  $('res-solved').textContent = `${solved} / ${r.tasks.length}`;
  const pct = solved / r.tasks.length;
  $('res-rank').textContent = pct >= 0.9 ? 'КИБЕР-АРХИТЕКТОР' : pct >= 0.7 ? 'СЕНЬОР ХАКЕР' : pct >= 0.4 ? 'МИДЛ ИНЖЕНЕР' : 'Новичок-скриптер';
  const st = { solved: ['✅', 'text-emerald-400'], failed: ['❌', 'text-pink-400'], skipped: ['⏭', 'text-cyan-600'], active: ['…', 'text-amber-400'], 'not-reached': ['·', 'text-cyan-800'] };
  $('res-tasks').innerHTML = r.tasks.map((t) => `
    <div class="flex items-center gap-2 p-1.5 rounded bg-gray-950/60">
      <span class="w-5 text-cyan-700">${t.n}</span><span class="chip t-${t.type} w-20 justify-center">${TYPE_LABEL[t.type]}</span>
      <span class="flex-grow truncate text-cyan-200">${esc(t.title)}</span>
      ${t.pinpoint ? '<span title="Точно нашёл баг">🎯</span>' : ''}${t.hints ? `<span class="text-amber-400">💡${t.hints}</span>` : ''}
      ${t.sec != null && t.status === 'solved' ? `<span class="text-cyan-700">${t.sec}с</span>` : ''}
      <span class="${st[t.status][1]}">${st[t.status][0]}</span><b class="w-12 text-right text-emerald-400">${t.points || ''}</b>
    </div>`).join('');
}

/** Возвращает 'win' | 'lose' | 'draw' | null (для звука). */
export function renderResultsBoard(rows, room, myId) {
  $('res-board').innerHTML = rows.map((r, i) => `
    <div class="flex justify-between p-2 rounded ${r.id === myId ? 'bg-cyan-950/60 border border-cyan-500/40 text-cyan-100' : 'text-cyan-400/80'}">
      <span class="truncate"><b class="text-emerald-400 mr-2">${i < 3 ? ['🥇', '🥈', '🥉'][i] : '#' + (i + 1)}</b>${r.bot ? '🤖 ' : ''}${esc(r.name)} ${r.finished || room.state === 'finished' ? '' : '<span class="text-amber-500 text-[10px]">играет…</span>'}</span>
      <span><b class="text-cyan-200">${r.score}</b> <span class="text-cyan-700">${r.solved}/${r.total}</span></span>
    </div>`).join('');
  if (room.mode !== 'duel' || room.state !== 'finished' || rows.length < 2) return null;
  const me = rows.find((r) => r.id === myId), op = rows.find((r) => r.id !== myId);
  if (!me || !op) return null;
  const res = me.score > op.score ? 'win' : me.score < op.score ? 'lose' : 'draw';
  const b = $('res-banner');
  b.className = `result-banner ${res}`;
  b.textContent = { win: 'ПОБЕДА', lose: 'ПОРАЖЕНИЕ', draw: 'НИЧЬЯ' }[res];
  show(b, true);
  $('res-title').textContent = `${me.score} : ${op.score} против ${op.bot ? '🤖 ' : ''}${op.name}`;
  $('res-title').className = 'text-xl font-bold tracking-wider text-cyan-200 mb-1';
  return res;
}
