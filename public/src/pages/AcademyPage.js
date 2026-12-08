/** Академия: карта курса — 14 базовых + 6 продвинутых тем, открываются строго по порядку. */
import api from '../services/api.js';
import S, { setXp } from '../state/store.js';
import { navigate } from '../routing/router.js';
import { $, esc } from '../utils/dom.js';
import { langBadge } from '../utils/lang.js';
import { toast } from '../components/Toast.js';
import { openLangPicker } from '../components/LangPicker.js';
import { TopicNode } from '../components/TopicNode.js';
import { Leaderboard } from '../components/Leaderboard.js';
import { ProgressBar } from '../components/ProgressBar.js';

let onResize = null;

function drawMapPath() {
  const map = $('course-map'), svg = $('map-svg');
  if (!map || !svg) return;
  const box = map.getBoundingClientRect();
  const pts = [...map.querySelectorAll('.map-node .orb')].map((o) => {
    const r = o.getBoundingClientRect();
    return [r.left - box.left + r.width / 2, r.top - box.top + r.height / 2, o.closest('.map-node').classList.contains('done')];
  });
  if (pts.length < 2) return;
  svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
  let html = '';
  for (let i = 1; i < pts.length; i++) {
    const [x1, y1, d1] = pts[i - 1], [x2, y2] = pts[i];
    const my = (y1 + y2) / 2;
    html += `<path d="M${x1},${y1} C${x1},${my} ${x2},${my} ${x2},${y2}" fill="none" stroke="${d1 ? '#00FF66' : 'rgba(0,240,255,.35)'}" stroke-width="3" stroke-dasharray="${d1 ? '0' : '8 8'}" stroke-linecap="round"/>`;
  }
  svg.innerHTML = html;
}

const AcademyPage = {
  title: 'Академия',
  render: () => `
    <section class="w-full max-w-5xl mx-auto">
      <div class="course-hero">
        <div class="cb-card">
          <div class="cb-kicker"><i class="fa-solid fa-graduation-cap"></i> Академия CodeBattle</div>
          <div class="cb-row" style="margin-top:6px; flex-wrap:wrap">
            <h1 class="cb-h1" id="course-title">${langBadge(S.lang)}</h1><span class="cb-grow"></span>
            <button class="btn btn-ghost btn-sm" data-act="lang"><i class="fa-solid fa-shuffle"></i> Другой язык</button>
            <a href="/arena" data-link class="btn btn-pink btn-sm"><i class="fa-solid fa-khanda"></i> Проверить себя в Арене</a>
          </div>
          <p class="cb-sub" style="margin:6px 0 12px">Порядок: <b>теория</b> (запусти все примеры) → <b>квиз</b> (все ответы верно) → <b>практика</b> (все задачи приняты). Только тогда откроется следующая тема.</p>
          <div id="course-progress">${ProgressBar(0)}</div>
          <div class="course-stats">
            <div><b id="course-done">0/20</b><span>тем пройдено</span></div>
            <div><b id="course-xp" class="text-amber-400">0</b><span>XP</span></div>
            <div><b id="course-rank" class="text-emerald-400">—</b><span>ранг</span></div>
          </div>
        </div>
        <div class="cb-card"><div class="cb-kicker" style="margin-bottom:8px"><i class="fa-solid fa-trophy text-amber-400"></i> Топ студентов по языку</div><div id="course-top"></div></div>
      </div>
      <div class="map" id="course-map"><div class="text-center text-cyan-600 py-10"><i class="fa-solid fa-spinner fa-spin"></i> Загружаю карту курса…</div></div>
    </section>`,

  async mount(root) {
    root.addEventListener('click', (e) => {
      if (e.target.closest('[data-act="lang"]')) openLangPicker({ onPick: () => navigate('/academy') });
      const n = e.target.closest('.map-node');
      if (!n) return;
      if (n.dataset.locked) return toast('Эта тема закрыта: сначала полностью пройди предыдущую 🔒', 'info');
      navigate(`/academy/${n.dataset.topic}`);
    });
    root.addEventListener('keydown', (e) => { const n = e.target.closest('.map-node'); if (n && e.key === 'Enter') n.click(); });
    const o = await api.call('course_overview', { lang: S.lang });
    setXp(o.totalXp);
    const avg = Math.round(o.topics.reduce((s, t) => s + t.progress.pct, 0) / o.topics.length);
    $('course-progress').innerHTML = ProgressBar(avg);
    $('course-done').textContent = `${o.done}/${o.topics.length}`;
    $('course-xp').textContent = o.xp;
    $('course-rank').textContent = o.rank;
    $('course-top').innerHTML = Leaderboard(o.top.map((r) => ({ name: r.name, value: `<b class="text-amber-400">${r.xp}</b><span class="cb-muted text-xs">XP</span>` })));
    const nextIdx = o.topics.findIndex((t) => !t.progress.complete);
    $('course-map').innerHTML = '<svg class="map-path" id="map-svg"></svg>' + o.topics.map((t, i) => TopicNode(t, i, nextIdx)).join('')
      + (o.staff ? '<p class="text-center cb-muted text-xs">Вы преподаватель/админ — все темы открыты для просмотра.</p>' : '');
    requestAnimationFrame(drawMapPath);
    onResize = () => { clearTimeout(onResize._t); onResize._t = setTimeout(drawMapPath, 150); };
    window.addEventListener('resize', onResize);
  },
  destroy() { if (onResize) window.removeEventListener('resize', onResize); },
};

export default AcademyPage;
