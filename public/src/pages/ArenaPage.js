/** Арена: дуэль со случайным соперником, с другом по коду, с ботом, соло; рейтинги. */
import api from '../services/api.js';
import auth from '../services/auth.js';
import sound from '../services/sound.js';
import S, { setBattle } from '../state/store.js';
import { navigate } from '../routing/router.js';
import { $, esc } from '../utils/dom.js';
import { LANG, langLabel } from '../utils/lang.js';
import { toast } from '../components/Toast.js';
import { openLangPicker } from '../components/LangPicker.js';
import { Leaderboard } from '../components/Leaderboard.js';

async function enter(promise) {
  try {
    const r = await promise;
    setBattle({ role: 'player', code: r.room.code, playerId: r.player.id });
    navigate(`/battle/${r.room.code}`);
  } catch (e) { toast(e.message, 'err'); }
}

const ArenaPage = {
  title: 'Арена',
  render: () => {
    const staff = auth.has('teacher', 'admin');
    return `
    <section class="w-full max-w-6xl mx-auto">
      <div class="arena-grid">
        <div>
          <div class="cb-card" style="text-align:center; border-color:rgba(255,0,85,.4)">
            <div class="cb-kicker"><i class="fa-solid fa-khanda text-pink-400"></i> Арена · дуэль студент против студента</div>
            <div class="cb-row" style="justify-content:center; margin-top:4px; flex-wrap:wrap">
              <span class="text-cyan-300 text-sm">Оружие:</span><span class="hdr-chip ${LANG[S.lang].cls}" data-act="lang">${langLabel(S.lang)}</span>
            </div>
            <button class="fight-btn" data-act="find" id="fight-btn"><i class="fa-solid fa-khanda"></i><span>Найти соперника</span><small id="arena-online">случайный студент онлайн</small></button>
            <p class="cb-sub">Матчмейкинг соединит тебя с другим студентом, который выбрал тот же язык.<br>Битва стартует автоматически — преподаватель не нужен.</p>
          </div>
          <div class="arena-modes">
            <div class="cb-card mode-card">
              <h4 class="text-emerald-400"><i class="fa-solid fa-user-group"></i> Дуэль с другом</h4>
              <p>Создай дуэль и отправь код другу — или введи код, который прислали тебе (подходит и для групповой битвы преподавателя).</p>
              <button class="btn btn-primary btn-sm" data-act="private"><i class="fa-solid fa-plus"></i> Создать дуэль</button>
              <form class="cb-row" id="join-form"><input id="join-code" maxlength="5" placeholder="КОД" class="input text-center tracking-[.4em] uppercase py-1.5"><button class="btn btn-ghost btn-sm">Войти</button></form>
            </div>
            <div class="cb-card mode-card">
              <h4 class="text-amber-400"><i class="fa-solid fa-robot"></i> Тренировочный бот</h4>
              <p>Нет никого онлайн? Сразись с ботом: те же правила, тот же таймер.</p>
              <button class="btn btn-amber btn-sm" data-act="bot"><i class="fa-solid fa-play"></i> Бой с ботом</button>
              <select id="solo-preset" class="input text-sm py-1.5"></select>
              <button class="btn btn-ghost btn-sm" data-act="solo"><i class="fa-solid fa-user-astronaut"></i> Соло-тренировка</button>
            </div>
            <div class="cb-card mode-card">
              <h4 class="text-pink-400"><i class="fa-solid fa-chalkboard-user"></i> Групповая битва</h4>
              <p>${staff ? 'Создайте комнату для всей группы в панели преподавателя: live-лидерборд и аналитика ошибок.' : 'Её запускает преподаватель. Получи у него код из 5 символов и введи его слева.'}</p>
              ${staff ? '<a href="/teacher" data-link class="btn btn-pink btn-sm"><i class="fa-solid fa-tower-broadcast"></i> Панель преподавателя</a>' : '<span class="cb-tag text-cyan-500" style="align-self:flex-start">код от преподавателя</span>'}
            </div>
          </div>
        </div>
        <div class="space-y-4">
          <div class="cb-card"><div class="cb-kicker" style="margin-bottom:8px"><i class="fa-solid fa-crown text-amber-400"></i> Топ дуэлянтов · ${LANG[S.lang].name}</div><div id="duel-top" class="text-sm"></div></div>
          <div class="cb-card"><div class="cb-kicker" style="margin-bottom:8px"><i class="fa-solid fa-trophy text-emerald-400"></i> Рекорды битв</div><div id="global-top" class="text-sm"></div></div>
          <div class="cb-card text-xs">
            <div class="cb-kicker" style="margin-bottom:8px"><i class="fa-solid fa-gamepad text-cyan-400"></i> Раунды дуэли</div>
            <div class="space-y-2">
              <div class="flex gap-3"><span class="chip t-quiz shrink-0">Quiz</span><span class="text-cyan-300/80">20 сек на вопрос, бонус за скорость</span></div>
              <div class="flex gap-3"><span class="chip t-debug shrink-0">Debug</span><span class="text-cyan-300/80">Найди строку с багом 🎯 и исправь</span></div>
              <div class="flex gap-3"><span class="chip t-race shrink-0">Race</span><span class="text-cyan-300/80">Напиши программу — проверка на скрытых тестах</span></div>
            </div>
          </div>
        </div>
      </div>
    </section>`;
  },

  async mount(root) {
    root.addEventListener('click', (e) => {
      const a = e.target.closest('[data-act]');
      if (!a) return;
      const act = a.dataset.act;
      if (act === 'lang') openLangPicker({ onPick: () => navigate('/arena') });
      if (act === 'find') { sound('start'); navigate('/arena/match'); }
      if (act === 'private') enter(api.call('duel_private', { lang: S.lang }));
      if (act === 'bot') { sound('start'); enter(api.call('duel_bot', { lang: S.lang })); }
      if (act === 'solo') { sound('start'); enter(api.call('solo', { lang: S.lang, preset: $('solo-preset').value })); }
    });
    $('join-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const code = $('join-code').value.trim().toUpperCase();
      if (code.length !== 5) return toast('Код комнаты — 5 символов', 'err');
      navigate(`/battle/${code}`);
    });
    try {
      if (!S.presets.length) S.presets = await api.call('presets');
      $('solo-preset').innerHTML = S.presets.map((p) => `<option value="${p.key}">Соло: ${esc(p.name)}</option>`).join('');
      $('solo-preset').value = 'debug';
      const [duels, top, st] = await Promise.all([api.call('duel_top', { lang: S.lang }), api.call('global_top', { lang: S.lang }), api.call('duel_stats')]);
      $('duel-top').innerHTML = Leaderboard(duels.map((r) => ({ name: r.name, value: `<b class="text-emerald-400">${r.wins}</b><span class="cb-muted text-xs">W</span> <b class="text-pink-400">${r.losses}</b><span class="cb-muted text-xs">L</span>` })), 'Ещё не было дуэлей на этом языке');
      $('global-top').innerHTML = Leaderboard(top.map((r) => ({ name: r.name, value: `<b class="text-cyan-200">${r.score}</b><span class="cb-muted text-xs">${r.solved}/${r.total}</span>` })));
      const w = st.waiting[S.lang] || 0;
      $('arena-online').textContent = w ? `${w} уже ждёт соперника!` : `идёт дуэлей: ${st.live}`;
    } catch { /* */ }
  },
};

export default ArenaPage;
