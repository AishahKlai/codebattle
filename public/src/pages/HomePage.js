/** Главная: два портала (Академия / Арена) + витрина возможностей (mock data). */
import api from '../services/api.js';
import auth from '../services/auth.js';
import sound from '../services/sound.js';
import S, { setXp } from '../state/store.js';
import { navigate } from '../routing/router.js';
import { $, esc } from '../utils/dom.js';
import { langBadge } from '../utils/lang.js';
import FX from '../utils/fx.js';
import { openLangPicker } from '../components/LangPicker.js';
import { features, steps, news, faq } from '../data/mock.js';

const HomePage = {
  title: 'Главная',
  render: () => `
    <section class="w-full max-w-[1400px] mx-auto">
      <div class="portal-head"><div class="cb-kicker">// агент <span class="text-emerald-400">${esc(auth.user.name)}</span>, выбери путь</div></div>
      <div class="portal-wrap">
        <div class="portal portal-academy" tabindex="0" role="button" data-path="academy">
          <canvas id="fx-academy"></canvas>
          <div class="portal-inner">
            <div class="portal-icon"><i class="fa-solid fa-graduation-cap"></i></div>
            <div class="portal-title">АКАДЕМИЯ</div>
            <p class="portal-desc">14 базовых и 6 продвинутых тем для Python, C++ и Java. Теория с живыми примерами, квизы и задачи с автопроверкой. Темы открываются по порядку.</p>
            <div class="portal-feats"><span>20 тем</span><span>60 уроков</span><span>120 решений</span><span>XP и ранги</span></div>
            <span class="portal-cta"><i class="fa-solid fa-book-open"></i> Учиться</span>
            <div class="portal-stat" id="portal-academy-stat"></div>
          </div>
        </div>
        <div class="portal-vs">ИЛИ</div>
        <div class="portal portal-arena" tabindex="0" role="button" data-path="arena">
          <canvas id="fx-arena"></canvas>
          <div class="portal-inner">
            <div class="portal-icon"><i class="fa-solid fa-khanda"></i></div>
            <div class="portal-title">АРЕНА</div>
            <p class="portal-desc">Дуэль 1 на 1 с другим студентом — без преподавателя. Квиз, поиск бага и код на скорость.</p>
            <div class="portal-feats"><span>PvP 1×1</span><span>Live-счёт</span><span>Debug</span><span>Code Race</span></div>
            <span class="portal-cta"><i class="fa-solid fa-bolt"></i> В бой</span>
            <div class="portal-stat" id="portal-arena-stat"></div>
          </div>
        </div>
      </div>
    </section>

    <section class="home-section w-full max-w-6xl mx-auto">
      <h2 class="section-title">Что умеет CodeBattle</h2>
      <div class="feature-grid">${features.map((f) => `
        <div class="cb-card feature"><i class="fa-solid ${f.icon} ${f.color}"></i><h3>${esc(f.title)}</h3><p>${esc(f.text)}</p></div>`).join('')}</div>
    </section>

    <section class="home-section w-full max-w-6xl mx-auto">
      <h2 class="section-title">Как это работает</h2>
      <div class="steps-grid">${steps.map((s) => `<div class="step"><span class="step-n">${s.n}</span><b>${esc(s.title)}</b><p>${esc(s.text)}</p></div>`).join('')}</div>
    </section>

    <section class="home-section w-full max-w-6xl mx-auto home-two">
      <div class="cb-card"><h2 class="section-title" style="margin-top:0">Новости платформы</h2>
        ${news.map((n) => `<div class="news-row"><span class="cb-tag text-cyan-300">${esc(n.tag)}</span><span class="cb-grow">${esc(n.text)}</span><span class="cb-muted text-xs">${esc(n.date)}</span></div>`).join('')}</div>
      <div class="cb-card" id="faq"><h2 class="section-title" style="margin-top:0">Частые вопросы</h2>
        ${faq.map((f) => `<details class="faq"><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div>
    </section>`,

  async mount(root) {
    FX.start();
    const go = (path) => {
      sound('click');
      openLangPicker({
        kicker: path === 'academy' ? 'Академия' : 'Арена',
        title: path === 'academy' ? 'На каком языке учимся?' : 'Выбери оружие для дуэли',
        onPick: () => navigate(path === 'academy' ? '/academy' : '/arena'),
      });
    };
    root.addEventListener('click', (e) => { const p = e.target.closest('[data-path]'); if (p) go(p.dataset.path); });
    root.addEventListener('keydown', (e) => { const p = e.target.closest('[data-path]'); if (p && e.key === 'Enter') go(p.dataset.path); });
    try {
      const o = await api.call('course_overview', { lang: S.lang });
      setXp(o.totalXp);
      const pct = Math.round(o.topics.reduce((s, t) => s + t.progress.pct, 0) / o.topics.length);
      $('portal-academy-stat').innerHTML = o.xp
        ? `${langBadge(S.lang)} · пройдено ${pct}% · <b class="text-amber-400">${o.xp} XP</b> · ${esc(o.rank)}`
        : 'Начни с темы 1 — это займёт 5 минут';
      const st = await api.call('duel_stats');
      const waiting = Object.values(st.waiting).reduce((a, b) => a + b, 0);
      $('portal-arena-stat').innerHTML = `<i class="fa-solid fa-circle text-emerald-400" style="font-size:.5rem"></i> ищут соперника: <b>${waiting}</b> · идёт дуэлей: <b>${st.live}</b>`;
    } catch { /* */ }
  },
  destroy() { FX.stop(); },
};

export default HomePage;
