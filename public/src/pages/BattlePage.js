/**
 * Страница битвы /battle/:code — одна для всех режимов:
 *   организатор групповой битвы → панель HostDashboard
 *   игрок → лобби → (VS для дуэли) → задания → итоги
 */
import api from '../services/api.js';
import auth from '../services/auth.js';
import sound from '../services/sound.js';
import S, { setBattle } from '../state/store.js';
import { navigate } from '../routing/router.js';
import { $, esc, fmt, show } from '../utils/dom.js';
import { langBadge, TYPE_LABEL } from '../utils/lang.js';
import { highlight, diffHtml } from '../utils/highlight.js';
import { toast } from '../components/Toast.js';
import { openModal, closeModal } from '../components/Modal.js';
import { showVersus, hideVersus, versusOpen } from '../components/VersusScreen.js';
import { CodeWorkspaceTemplate, mountCodeWorkspace } from '../components/game/CodeWorkspace.js';
import { QuizRoundTemplate, createQuizRound } from '../components/game/QuizRound.js';
import { DuelBarTemplate, renderDuelBar } from '../components/game/DuelBar.js';
import { HostDashboardTemplate, renderHostHeader, renderHostBoard, renderAnalytics, addFeed } from '../components/game/HostDashboard.js';
import { BattleResultsTemplate, renderResultsSummary, renderResultsBoard } from '../components/game/BattleResults.js';

let B = null; // состояние текущей страницы битвы

const serverNow = () => Date.now() + (B ? B.offset : 0);

function setRoom(room) {
  if (!room || !B) return;
  B.room = room;
  B.offset = room.serverNow - Date.now();
}

function view(name) {
  ['lobby', 'host', 'game', 'results'].forEach((v) => show(`view-${v}`, v === name));
  B.view = name;
  if (name === 'game') setTimeout(() => B.ws && B.ws.editor.refresh(), 30);
}

// ------------------------------------------------------------------ вход в комнату
function enterAsPlayer(r) {
  setBattle({ role: 'player', code: r.room.code, playerId: r.player.id });
  B.playerId = r.player.id;
  setRoom(r.room);
  B.rows = r.rows || [];
  const room = r.room;
  if (room.state === 'lobby') {
    if (room.mode === 'duel' && room.startsAt) showVS();
    else renderLobby();
  } else if (room.state === 'running') startGame();
  else showResults('finished');
}

function enterAsHost(r) {
  setBattle({ role: 'host', code: r.room.code, hostKey: r.hostKey });
  setRoom(r.room);
  B.rows = r.rows || [];
  renderHostHeader(r.room);
  $('host-feed').innerHTML = '';
  (r.feed || []).slice().reverse().forEach(addFeed);
  renderHostBoard(r.room, B.rows);
  if (r.analytics) renderAnalytics(r.analytics);
  view('host');
  startClock();
}

function renderLobby() {
  view('lobby');
  const room = B.room;
  $('lobby-code').textContent = room.code;
  $('lobby-preset').innerHTML = `${langBadge(room.lang)} · ${esc(room.preset.name)} — ${esc(room.preset.desc)}`;
  $('lobby-wait').innerHTML = room.mode === 'duel'
    ? `Ждём второго игрока. Отправь другу код <b class="text-emerald-400">${esc(room.code)}</b> или ссылку <span class="text-cyan-300 select-all">${location.origin}/join/${esc(room.code)}</span>`
    : 'Ожидаем, пока организатор запустит битву…';
  $('lobby-players').innerHTML = B.rows.map((r) => `<span class="chip ${r.id === B.playerId ? 't-race' : 't-quiz'}">${esc(r.name)}</span>`).join('');
}

function showVS() {
  const me = B.rows.find((r) => r.id === B.playerId) || { name: auth.user.name };
  const op = B.rows.find((r) => r.id !== B.playerId) || { name: '???' };
  renderLobby();
  showVersus({ me, op, room: B.room, now: serverNow });
}

// ------------------------------------------------------------------ таймер битвы
function startClock() {
  clearInterval(B.clock);
  const tick = () => {
    if (!B || !B.room) return;
    const room = B.room;
    const txt = room.state === 'running' && room.endsAt ? fmt(room.endsAt - serverNow()) : room.state === 'lobby' ? fmt(room.durationMs) : '00:00';
    if ($('host-timer')) $('host-timer').textContent = txt;
    if ($('g-battle-timer')) {
      $('g-battle-timer').textContent = txt;
      const left = room.endsAt ? room.endsAt - serverNow() : Infinity;
      $('g-battle-timer').className = `mono ${left < 60000 ? 'text-pink-400 animate-pulse' : 'text-cyan-200'}`;
    }
  };
  tick();
  B.clock = setInterval(tick, 500);
}

// ------------------------------------------------------------------ игра
function startGame() {
  hideVersus();
  view('game');
  show('duel-bar', B.room.mode === 'duel');
  startClock();
  loadTask();
}

async function loadTask() {
  closeModal();
  B.quiz.hide(); B.ws.hide(); B.ws.stop();
  let r;
  try { r = await api.call('task'); } catch (e) { toast(e.message, 'err'); return; }
  if (r.done) return showResults('done');
  B.task = r.task;
  $('g-num').textContent = `${r.index + 1}/${r.total}`;
  $('g-score').textContent = r.score;
  $('g-type').className = `chip t-${r.task.type}`;
  $('g-type').textContent = TYPE_LABEL[r.task.type];
  $('g-pips').innerHTML = B.room.taskTypes.map((t, i) => `<span class="pip ${t} ${i < r.index ? 'done' : ''} ${i === r.index ? 'cur' : ''}" title="${i + 1}. ${TYPE_LABEL[t]}"></span>`).join('');
  updateRank();
  if (r.task.type === 'quiz') B.quiz.show(r, B.room.lang);
  else B.ws.show(r, B.room.lang);
}

function updateRank() {
  if (!B || !B.playerId) return;
  const i = B.rows.findIndex((r) => r.id === B.playerId);
  if ($('g-rank')) $('g-rank').textContent = i >= 0 ? `${i + 1}/${B.rows.length}` : '—';
  if ($('side-board')) $('side-board').innerHTML = B.rows.slice(0, 12).map((r, k) => `
    <div class="flex justify-between gap-2 p-1.5 rounded ${r.id === B.playerId ? 'bg-cyan-950/70 border border-cyan-500/40' : ''}">
      <span class="truncate"><b class="${k < 3 ? 'text-amber-400' : 'text-cyan-600'}">${k + 1}</b> ${r.bot ? '🤖 ' : ''}${esc(r.name)}${r.finished ? ' 🏁' : ''}</span><b class="text-emerald-400">${r.score}</b></div>`).join('');
  if (B.room && B.room.mode === 'duel') renderDuelBar(B.rows, B.playerId);
}

function battleAdapter() {
  return {
    mode: 'battle',
    run: (code) => api.call('run', { code }),
    submit: (code) => api.call('submit', { code }),
    trace: (code, input) => api.call('trace', { code, input }),
    hint: () => api.call('hint'),
    pinpoint: (line) => api.call('pinpoint', { line }),
    async skip() {
      if (!confirm('Пропустить задание? Очки за него не начислятся.')) return;
      try {
        const r = await api.call('skip');
        if (r.fix) openModal(`<h3 class="text-xl font-bold text-pink-300 mb-2"><i class="fa-solid fa-forward mr-2"></i>Задание пропущено</h3>
          <p class="text-sm text-cyan-200 mb-3"><b class="text-amber-300">В чём был баг:</b> ${esc(r.explain)}</p>${diffHtml(r.original, r.fix, 'Исходный код → исправление')}
          <div class="mt-4 text-right"><button class="btn btn-primary" data-next>Дальше <i class="fa-solid fa-arrow-right"></i></button></div>`, { closable: false });
        else if (r.solution) openModal(`<h3 class="text-xl font-bold text-pink-300 mb-2"><i class="fa-solid fa-forward mr-2"></i>Задание пропущено</h3>
          <div class="text-[11px] uppercase tracking-widest text-cyan-500 mb-1">Эталонное решение</div><pre class="code-block cm-s-default text-xs no-copy">${highlight(r.solution, B.room.lang)}</pre>
          <div class="mt-4 text-right"><button class="btn btn-primary" data-next>Дальше <i class="fa-solid fa-arrow-right"></i></button></div>`, { closable: false });
        else loadTask();
      } catch (e) { toast(e.message, 'err'); }
    },
    onAccepted(r, myCode) {
      $('g-score').textContent = r.score;
      const rows = (r.breakdown || []).map(([k, v]) => `<div class="flex justify-between"><span class="text-cyan-400">${esc(k)}</span><b class="${v < 0 ? 'text-pink-400' : 'text-emerald-400'}">${v > 0 ? '+' : ''}${v}</b></div>`).join('');
      openModal(`
        <div class="text-center mb-4"><div class="text-5xl mb-2">${B.task.type === 'boss' ? '👑' : '✅'}</div>
          <h3 class="text-3xl font-extrabold text-emerald-400 text-glow-green tracking-widest">ACCEPTED</h3><div class="text-2xl text-cyan-100 mt-1">+${r.points} pts</div></div>
        <div class="bg-gray-950 border border-cyan-900 rounded-lg p-3 text-sm space-y-1 mb-4 max-w-sm mx-auto">${rows}
          <div class="flex justify-between border-t border-cyan-900 pt-1"><span class="text-cyan-300">Итого за задание</span><b class="text-emerald-300">${r.points}</b></div></div>
        ${r.explain ? `<div class="mb-3 text-sm"><b class="text-amber-300"><i class="fa-solid fa-bug mr-1"></i>Разбор бага:</b> <span class="text-cyan-200">${esc(r.explain)}</span></div>
          ${diffHtml(r.original, myCode, 'Как ты исправил(а): исходный код → твой код')}
          <details class="mt-2 text-xs"><summary class="cursor-pointer text-cyan-500">Эталонное исправление</summary>${diffHtml(r.original, r.fix, '')}</details>` : ''}
        ${r.solution ? `<details class="mt-2 text-xs"><summary class="cursor-pointer text-cyan-500">Сравнить с эталонным решением</summary><pre class="code-block cm-s-default text-xs mt-1 no-copy">${highlight(r.solution, B.room.lang)}</pre></details>` : ''}
        <div class="mt-5 text-right"><button class="btn btn-primary" data-next>Следующее задание <i class="fa-solid fa-arrow-right"></i></button></div>`, { closable: false });
    },
  };
}

// ------------------------------------------------------------------ итоги
async function showResults(reason) {
  B.quiz.hide(); B.ws.stop(); closeModal(); hideVersus();
  view('results');
  try {
    const r = await api.call('my_results');
    B.rows = r.rows;
    renderResultsSummary(r, reason, B.room.mode === 'duel', B.playerId);
    const res = renderResultsBoard(B.rows, B.room, B.playerId);
    if (res && !B.played) { B.played = true; sound(res === 'lose' ? 'wrong' : 'boss'); }
  } catch (e) { toast(e.message, 'err'); }
}

// ------------------------------------------------------------------ страница
const BattlePage = {
  title: 'Битва',
  render: () => `
    <section id="view-lobby" class="hidden-i w-full max-w-xl mx-auto">
      <div class="panel glow-blue p-8 text-center">
        <div class="text-5xl mb-4 text-emerald-400 animate-pulse"><i class="fa-solid fa-satellite"></i></div>
        <h2 class="text-2xl font-bold text-glow-blue mb-1">ВЫ В КОМНАТЕ <span id="lobby-code" class="text-emerald-400"></span></h2>
        <p class="text-cyan-400/70 text-sm mb-1" id="lobby-preset"></p>
        <p class="text-cyan-400/70 text-sm mb-6" id="lobby-wait"></p>
        <div id="lobby-players" class="flex flex-wrap justify-center gap-2 mb-6"></div>
        <a href="/arena" data-link class="btn btn-ghost"><i class="fa-solid fa-xmark"></i> Выйти</a>
      </div>
    </section>
    ${HostDashboardTemplate()}
    <section id="view-game" class="hidden-i w-full max-w-[1400px] mx-auto">
      ${DuelBarTemplate()}
      <div class="panel px-4 py-3 mb-3 flex flex-wrap items-center gap-x-6 gap-y-2 justify-between text-sm">
        <div class="flex items-center gap-3"><span id="g-type" class="chip t-quiz">Quiz</span><span class="text-cyan-400">ЗАДАНИЕ <b id="g-num" class="text-emerald-400">1/10</b></span></div>
        <div id="g-pips" class="flex gap-1 order-last w-full sm:w-auto sm:order-none"></div>
        <div class="flex items-center gap-5">
          <span title="Время до конца битвы"><i class="fa-solid fa-hourglass-half text-cyan-500 mr-1"></i><b id="g-battle-timer" class="mono">--:--</b></span>
          <span>СЧЁТ: <b id="g-score" class="text-emerald-400 text-lg">0</b></span><span>МЕСТО: <b id="g-rank" class="text-pink-400">—</b></span>
        </div>
      </div>
      ${QuizRoundTemplate()}
      ${CodeWorkspaceTemplate({ sidePanel: true })}
    </section>
    ${BattleResultsTemplate()}`,

  async mount(root, { code }) {
    code = String(code).toUpperCase();
    B = { code, rows: [], room: null, view: null, offs: [], offset: 0 };
    B.ws = mountCodeWorkspace(root, battleAdapter());
    B.quiz = createQuizRound({ onScore: (s) => { $('g-score').textContent = s; }, onNext: () => loadTask() });
    root.addEventListener('click', (e) => {
      const h = e.target.closest('[data-host]');
      if (h && h.dataset.host === 'start') api.call('start').then((room) => { setRoom(room); renderHostHeader(room); sound('start'); }).catch((er) => toast(er.message, 'err'));
      if (h && h.dataset.host === 'end' && confirm('Завершить битву для всех участников?')) api.call('end').catch((er) => toast(er.message, 'err'));
      if (e.target.closest('[data-res="again"]')) { B.leaving = true; navigate('/arena/match?auto=1'); }
    });
    // кнопка «дальше» в модальных окнах битвы
    B.modalNext = (e) => { if (e.target.closest('[data-next]')) { closeModal(); loadTask(); } };
    $('modal').addEventListener('click', B.modalNext);

    // push-события сервера
    B.offs.push(api.on('leaderboard', (d) => {
      B.rows = d.rows;
      if (d.room) setRoom(d.room);
      if (B.view === 'host') renderHostBoard(B.room, B.rows);
      if (B.view === 'lobby') renderLobby();
      if (B.view === 'game') updateRank();
      if (B.view === 'results') renderResultsBoard(B.rows, B.room, B.playerId);
    }));
    B.offs.push(api.on('feed', (item) => B.view === 'host' && addFeed(item)));
    B.offs.push(api.on('matched', (d) => { setRoom(d.room); B.rows = d.rows; if (B.playerId) showVS(); }));
    B.offs.push(api.on('started', (room) => {
      setRoom(room);
      if (B.view === 'host') { renderHostHeader(room); renderHostBoard(room, B.rows); startClock(); return; }
      if (versusOpen()) setTimeout(() => { if (B) startGame(); }, 700);
      else { sound('start'); startGame(); }
    }));
    B.offs.push(api.on('ended', (d) => {
      setRoom(d.room); B.rows = d.rows;
      if (B.view === 'host') { renderHostHeader(d.room); renderHostBoard(d.room, B.rows); renderAnalytics(d.analytics); toast('Битва завершена — смотрите аналитику ниже', 'info'); }
      else if (B.view === 'results') renderResultsBoard(B.rows, B.room, B.playerId);
      else showResults(d.reason);
    }));
    // переподключение (обрыв сети / второй компьютер уснул)
    B.offs.push(api.on('_open', () => { if (B) rejoin(true); }));

    await rejoin(false);
    // если «matched» пришёл, пока страница ещё открывалась
    const m = S.lastPush.matched;
    if (m && m.room.code === code && B.room && B.room.state === 'lobby') { setRoom(m.room); B.rows = m.rows; showVS(); }
  },

  destroy() {
    if (!B) return;
    clearInterval(B.clock);
    B.offs.forEach((off) => off());
    $('modal').removeEventListener('click', B.modalNext);
    B.ws.destroy(); B.quiz.destroy();
    hideVersus(); closeModal();
    const wasRunning = B.room && B.room.state !== 'finished';
    setBattle(null);
    S.lastPush.matched = null;
    B = null;
    // покидаем комнату на сервере (новый сокет — старый игрок станет «не в сети»)
    if (wasRunning) api.reset();
  },
};

async function rejoin(isReconnect) {
  const code = B.code;
  const sess = S.battle && S.battle.code === code ? S.battle : null;
  try {
    if (sess && sess.role === 'host') return enterAsHost(await api.call('host_rejoin', { code, hostKey: sess.hostKey }));
    const r = await api.call('join', { code, playerId: sess && sess.playerId });
    if (isReconnect && B.view === 'game' && r.room.state === 'running') { setRoom(r.room); B.rows = r.rows; updateRank(); return; }
    enterAsPlayer(r);
  } catch (e) {
    toast(e.message, 'err');
    setBattle(null);
    navigate('/arena', { replace: true });
  }
}

export default BattlePage;
