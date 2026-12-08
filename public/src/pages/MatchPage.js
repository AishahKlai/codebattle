/** Поиск соперника (матчмейкинг): радар, очередь, «сыграть с ботом», если долго никого нет. */
import api from '../services/api.js';
import S, { setBattle } from '../state/store.js';
import { navigate } from '../routing/router.js';
import { $, show } from '../utils/dom.js';
import { langBadge } from '../utils/lang.js';
import { toast } from '../components/Toast.js';

let M = null;

function goBattle(r) {
  setBattle({ role: 'player', code: r.room.code, playerId: r.player.id });
  M.found = true;
  navigate(`/battle/${r.room.code}`, { replace: true });
}

const MatchPage = {
  title: 'Поиск соперника',
  render: () => `
    <section class="w-full max-w-xl mx-auto">
      <div class="cb-card" style="text-align:center; border-color:rgba(255,0,85,.45)">
        <div class="cb-kicker">Матчмейкинг · ${langBadge(S.lang)}</div>
        <div class="radar" id="radar"><div class="me"></div></div>
        <h2 class="text-2xl font-bold text-pink-300 mb-1">Ищем соперника<span class="boot-cursor" style="margin-left:4px"></span></h2>
        <p class="cb-sub">В очереди на этом языке: <b id="match-queue" class="text-cyan-200">1</b> · прошло <b id="match-time" class="text-cyan-200 mono">0:00</b></p>
        <p class="cb-sub" style="margin-top:6px">На втором компьютере войди другим аккаунтом, выбери тот же язык и нажми «Найти соперника».</p>
        <div class="cb-row" style="justify-content:center; margin-top:18px; flex-wrap:wrap">
          <a href="/arena" data-link class="btn btn-ghost"><i class="fa-solid fa-xmark"></i> Отмена</a>
          <button id="match-bot" class="btn btn-amber hidden-i" data-act="bot"><i class="fa-solid fa-robot"></i> Сыграть с ботом</button>
        </div>
      </div>
    </section>`,

  async mount(root) {
    M = { found: false, timer: null, off: null };
    const radar = $('radar');
    for (let i = 0; i < 4; i++) {
      const b = document.createElement('span');
      b.className = 'blip';
      b.style.left = `${15 + Math.random() * 70}%`; b.style.top = `${15 + Math.random() * 70}%`;
      b.style.animationDelay = `${Math.random() * 2}s`;
      radar.appendChild(b);
    }
    // соперник нашёл нас, пока мы ждали в очереди
    M.off = api.on('duel_joined', (d) => goBattle(d));
    root.addEventListener('click', async (e) => {
      if (!e.target.closest('[data-act="bot"]')) return;
      try { await api.call('duel_cancel'); goBattle(await api.call('duel_bot', { lang: S.lang })); } catch (er) { toast(er.message, 'err'); }
    });
    try {
      const r = await api.call('duel_find', { lang: S.lang });
      if (!r.waiting) return goBattle(r);
      $('match-queue').textContent = r.inQueue || 1;
    } catch (e) { toast(e.message, 'err'); return navigate('/arena', { replace: true }); }
    const t0 = Date.now();
    let tick = 0;
    M.timer = setInterval(async () => {
      const s = Math.floor((Date.now() - t0) / 1000);
      if ($('match-time')) $('match-time').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      if (s >= 10) show('match-bot', true);
      if (++tick % 3 === 0) { try { const st = await api.call('duel_stats'); if ($('match-queue')) $('match-queue').textContent = st.waiting[S.lang] || 1; } catch { /* */ } }
    }, 1000);
  },
  destroy() {
    if (!M) return;
    clearInterval(M.timer);
    if (M.off) M.off();
    if (!M.found) api.call('duel_cancel').catch(() => {});
    M = null;
  },
};

export default MatchPage;
