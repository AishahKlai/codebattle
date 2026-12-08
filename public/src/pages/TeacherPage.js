/**
 * Панель преподавателя:
 *   • Студенты — прогресс каждого по 20 темам и 3 языкам, попытки, дуэли;
 *   • Групповые битвы — создать комнату для группы, вернуться в активную, итоги прошедших.
 */
import api from '../services/api.js';
import S, { setBattle } from '../state/store.js';
import { navigate } from '../routing/router.js';
import { $, esc, timeAgo } from '../utils/dom.js';
import { LANG, LANG_KEYS, langBadge } from '../utils/lang.js';
import { toast } from '../components/Toast.js';
import { openModal } from '../components/Modal.js';
import { PageHeader } from '../components/PageHeader.js';
import { StatCard } from '../components/StatCard.js';
import { DataTable } from '../components/DataTable.js';
import { Tabs } from '../components/Tabs.js';
import { EmptyState } from '../components/EmptyState.js';
import { LangProgressCards } from './ProfilePage.js';

let tab = 'students';

async function studentsTab() {
  $('t-body').innerHTML = `<div class="cb-row" style="margin-bottom:10px; flex-wrap:wrap"><input id="t-q" class="input" style="max-width:320px" placeholder="Поиск: имя, email, группа"><span class="cb-muted text-xs">Клик по строке — подробный прогресс студента</span></div><div id="t-table"></div>`;
  const load = async () => {
    const rows = await api.call('teacher_students', { q: $('t-q').value });
    $('t-stats').innerHTML = StatCard('студентов', rows.length, { icon: 'fa-users', color: 'text-cyan-300' })
      + StatCard('активны сегодня', rows.filter((r) => Date.now() - r.lastSeen < 86400000).length, { icon: 'fa-signal', color: 'text-emerald-400' })
      + StatCard('решено задач', rows.reduce((s, r) => s + LANG_KEYS.reduce((a, l) => a + r.langs[l].tasks, 0), 0), { icon: 'fa-code', color: 'text-amber-400' })
      + StatCard('дуэлей сыграно', rows.reduce((s, r) => s + r.duels.games, 0), { icon: 'fa-khanda', color: 'text-pink-400' });
    $('t-table').innerHTML = DataTable([
      { title: 'Студент', render: (r) => `<b class="text-cyan-100">${esc(r.name)}</b><br><span class="cb-muted text-[11px]">${esc(r.email)}</span>` },
      { title: 'Группа', render: (r) => esc(r.group || '—') },
      ...LANG_KEYS.map((l) => ({ title: LANG[l].name, cls: 'text-center', render: (r) => `<b class="text-amber-400">${r.langs[l].xp}</b><br><span class="cb-muted text-[11px]">тем ${r.langs[l].topicsDone}/${r.langs[l].topics.length || 20}</span>` })),
      { title: 'Попыток', cls: 'text-center', render: (r) => LANG_KEYS.reduce((s, l) => s + r.langs[l].attempts, 0) },
      { title: 'Дуэли W/L', cls: 'text-center', render: (r) => `<span class="text-emerald-400">${r.duels.wins}</span> / <span class="text-pink-400">${r.duels.losses}</span>` },
      { title: 'Был(а)', render: (r) => timeAgo(r.lastSeen) },
    ], rows, { rowAttrs: (r) => `data-student="${r.id}" class="clickable"`, empty: 'Студентов пока нет' });
  };
  let t;
  $('t-q').addEventListener('input', () => { clearTimeout(t); t = setTimeout(load, 250); });
  await load();
}

async function roomsTab() {
  if (!S.presets.length) S.presets = await api.call('presets');
  const presets = S.presets.filter((p) => p.key !== 'duel');
  $('t-body').innerHTML = `
    <div class="home-two">
      <form class="cb-card auth-form" id="room-form"><h2 class="section-title" style="margin-top:0"><i class="fa-solid fa-tower-broadcast text-pink-400"></i> Новая групповая битва</h2>
        <label>Язык<select class="input" name="lang">${LANG_KEYS.map((l) => `<option value="${l}" ${l === S.lang ? 'selected' : ''}>${LANG[l].name}</option>`).join('')}</select></label>
        <label>Формат<select class="input" name="preset" id="rf-preset">${presets.map((p) => `<option value="${p.key}">${esc(p.name)} · ${p.minutes} мин</option>`).join('')}</select></label>
        <label>Длительность, мин<input class="input" type="number" name="minutes" min="2" max="90" value="${presets[0].minutes}" id="rf-min"></label>
        <p class="cb-muted text-xs">После создания вы получите код из 5 символов. Студенты вводят его на Арене (или открывают ссылку), а вы нажимаете «Старт».</p>
        <button class="btn btn-pink"><i class="fa-solid fa-rocket"></i> Создать комнату</button></form>
      <div class="cb-card"><h2 class="section-title" style="margin-top:0">Активные комнаты</h2><div id="active-rooms"></div></div>
    </div>
    <div class="cb-card" style="margin-top:16px"><h2 class="section-title" style="margin-top:0">Итоги прошедших битв</h2><div id="past-rooms"></div></div>`;
  $('rf-preset').addEventListener('change', (e) => { $('rf-min').value = presets.find((p) => p.key === e.target.value).minutes; });
  $('room-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(e.target));
    try {
      const r = await api.call('create_room', { lang: fd.lang, preset: fd.preset, minutes: +fd.minutes });
      setBattle({ role: 'host', code: r.room.code, hostKey: r.hostKey });
      navigate(`/battle/${r.room.code}`);
    } catch (er) { toast(er.message, 'err'); }
  });
  const d = await api.call('teacher_rooms');
  $('active-rooms').innerHTML = d.active.length ? d.active.map((r) => `
    <div class="news-row"><b class="mono text-emerald-400">${r.code}</b>${langBadge(r.lang)}<span class="cb-grow">${esc(r.preset)} · ${r.players} уч. · ${({ lobby: 'ожидание', running: 'идёт', finished: 'завершена' })[r.state]}</span>
      <button class="btn btn-ghost btn-sm" data-open="${r.code}" data-key="${r.hostKey}">Открыть</button></div>`).join('') : EmptyState('Нет активных комнат', 'fa-door-open');
  $('past-rooms').innerHTML = d.past.length ? d.past.map((g) => `
    <details class="faq"><summary><b class="mono">${g.room}</b> · ${LANG[g.lang] ? LANG[g.lang].name : ''} · ${timeAgo(g.date)} · ${g.players.length} уч. · лидер: ${esc(g.players[0].name)} (${g.players[0].score})</summary>
      ${g.players.map((p, i) => `<div class="lb-row"><span class="pos">${i + 1}</span><span class="cb-grow">${esc(p.name)}</span><b class="text-emerald-400">${p.score}</b><span class="cb-muted text-xs">${p.solved}/${p.total}</span></div>`).join('')}</details>`).join('') : EmptyState('Пока нет завершённых битв', 'fa-flag-checkered');
}

async function studentModal(id) {
  const d = await api.call('teacher_student', { id });
  openModal(`
    <div class="cb-row" style="flex-wrap:wrap"><h3 class="text-xl font-bold text-cyan-100">${esc(d.user.name)}</h3><span class="cb-muted text-xs">${esc(d.user.email)} ${d.user.group ? '· ' + esc(d.user.group) : ''}</span><span class="cb-grow"></span><button class="btn btn-ghost btn-sm" data-close>✕</button></div>
    <p class="cb-muted text-xs" style="margin:4px 0 12px">Квадраты — 20 тем (14 базовых + 6 продвинутых): зелёный — пройдена полностью, голубой — в процессе. Наведите, чтобы увидеть процент и число попыток.</p>
    ${LangProgressCards(d.progress)}
    <div class="cb-muted text-xs" style="margin-top:10px">Дуэли: ${d.duels.wins} побед / ${d.duels.losses} поражений / ${d.duels.draws} ничьих</div>`);
}

const TeacherPage = {
  title: 'Преподаватель',
  render: () => `
    <section class="w-full max-w-6xl mx-auto">
      ${PageHeader('панель преподавателя', 'Кабинет преподавателя', 'Прогресс студентов, групповые битвы и их итоги')}
      <div class="stats-row" id="t-stats"></div>
      ${Tabs([{ id: 'students', text: 'Студенты', icon: 'fa-users' }, { id: 'rooms', text: 'Групповые битвы', icon: 'fa-tower-broadcast' }], tab)}
      <div id="t-body" style="margin-top:14px"></div>
    </section>`,
  async mount(root) {
    root.addEventListener('click', (e) => {
      const tb = e.target.closest('[data-tab]');
      if (tb) { tab = tb.dataset.tab; root.querySelectorAll('.tab').forEach((x) => x.classList.toggle('active', x === tb)); return tab === 'students' ? studentsTab() : roomsTab(); }
      const st = e.target.closest('[data-student]');
      if (st) return studentModal(st.dataset.student).catch((er) => toast(er.message, 'err'));
      const op = e.target.closest('[data-open]');
      if (op) { setBattle({ role: 'host', code: op.dataset.open, hostKey: op.dataset.key }); navigate(`/battle/${op.dataset.open}`); }
    });
    if (tab === 'students') await studentsTab(); else { await studentsTab(); tab = 'rooms'; await roomsTab(); }
  },
};

export default TeacherPage;
