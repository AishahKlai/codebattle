/**
 * Админ-панель: статистика платформы, пользователи (роль, блокировка, сброс прогресса,
 * удаление), создание аккаунтов (в т.ч. преподавателей), состояние компиляторов.
 */
import api from '../services/api.js';
import auth from '../services/auth.js';
import { $, esc, timeAgo } from '../utils/dom.js';
import { ROLE, roleBadge } from '../utils/lang.js';
import { toast } from '../components/Toast.js';
import { PageHeader } from '../components/PageHeader.js';
import { StatCard } from '../components/StatCard.js';
import { DataTable } from '../components/DataTable.js';

async function loadStats() {
  const s = await api.call('admin_stats');
  $('a-stats').innerHTML = StatCard('пользователей', s.users, { icon: 'fa-users', color: 'text-cyan-300' })
    + StatCard('студентов', s.byRole.student || 0, { icon: 'fa-user-graduate', color: 'text-emerald-400' })
    + StatCard('преподавателей', s.byRole.teacher || 0, { icon: 'fa-chalkboard-user', color: 'text-violet-400' })
    + StatCard('онлайн (10 мин)', s.online, { icon: 'fa-signal', color: 'text-emerald-400' })
    + StatCard('битв сыграно', s.results, { icon: 'fa-flag-checkered', color: 'text-amber-400' })
    + StatCard('дуэлей', s.duels, { icon: 'fa-khanda', color: 'text-pink-400' })
    + StatCard('комнат сейчас', `${s.rooms.running}/${s.rooms.total}`, { icon: 'fa-door-open', color: 'text-cyan-300' })
    + StatCard('заблокировано', s.blocked, { icon: 'fa-ban', color: 'text-pink-400' });
  $('a-system').innerHTML = `
    ${s.languages.map((l) => `<div class="news-row"><span class="${l.available ? 'text-emerald-400' : 'text-pink-400'}"><i class="fa-solid ${l.available ? 'fa-circle-check' : 'fa-circle-xmark'}"></i></span><b>${l.name}</b><span class="cb-grow cb-muted text-xs">${esc(l.version || 'не установлен')}</span></div>`).join('')}
    <div class="cb-muted text-xs" style="margin-top:8px">Контент: ${s.content.topics} тем · ${s.content.quiz} вопросов · ${s.content.practice} задач курса · ${s.content.debug} debug · ${s.content.race} race · ${s.content.boss} boss</div>`;
}

async function loadUsers() {
  const users = await api.call('admin_users', { q: $('a-q').value, role: $('a-role').value });
  const me = auth.user.id;
  $('a-users').innerHTML = DataTable([
    { title: 'ID', render: (u) => `<span class="cb-muted">${u.id}</span>` },
    { title: 'Пользователь', render: (u) => `<b class="text-cyan-100">${esc(u.name)}</b>${u.blocked ? ' <span class="res-pill lose">заблокирован</span>' : ''}<br><span class="cb-muted text-[11px]">${esc(u.email)}${u.group ? ' · ' + esc(u.group) : ''}</span>` },
    { title: 'Роль', render: (u) => (u.id === me ? roleBadge(u.role) : `<select class="input py-1 text-xs" data-role="${u.id}">${Object.entries(ROLE).map(([k, r]) => `<option value="${k}" ${k === u.role ? 'selected' : ''}>${r.name}</option>`).join('')}</select>`) },
    { title: 'XP', cls: 'text-center', render: (u) => `<b class="text-amber-400">${u.xp}</b>` },
    { title: 'Был(а)', render: (u) => timeAgo(u.lastSeen) },
    { title: 'Действия', render: (u) => (u.id === me ? '<span class="cb-muted text-xs">это вы</span>' : `<div class="cb-row" style="gap:4px; flex-wrap:wrap">
        <button class="mini-btn" data-block="${u.id}" data-v="${u.blocked ? 0 : 1}">${u.blocked ? '<i class="fa-solid fa-unlock"></i> Разблок.' : '<i class="fa-solid fa-ban"></i> Блок'}</button>
        <button class="mini-btn" data-reset="${u.id}" title="Сбросить прогресс Академии"><i class="fa-solid fa-rotate-left"></i></button>
        <button class="mini-btn" data-del="${u.id}" title="Удалить"><i class="fa-solid fa-trash"></i></button></div>`) },
  ], users, { empty: 'Никого не найдено' });
}

const AdminPage = {
  title: 'Админ-панель',
  render: () => `
    <section class="w-full max-w-6xl mx-auto">
      ${PageHeader('администрирование', 'Админ-панель', 'Пользователи, роли и состояние платформы')}
      <div class="stats-row" id="a-stats"></div>
      <div class="admin-grid">
        <div class="cb-card">
          <div class="cb-row" style="flex-wrap:wrap; margin-bottom:10px"><h2 class="section-title" style="margin:0">Пользователи</h2><span class="cb-grow"></span>
            <input id="a-q" class="input" style="max-width:220px" placeholder="Поиск: имя или email">
            <select id="a-role" class="input" style="max-width:170px"><option value="">Все роли</option>${Object.entries(ROLE).map(([k, r]) => `<option value="${k}">${r.name}</option>`).join('')}</select></div>
          <div id="a-users"></div>
        </div>
        <div class="space-y-4">
          <form class="cb-card auth-form" id="a-create"><h2 class="section-title" style="margin-top:0"><i class="fa-solid fa-user-plus text-emerald-400"></i> Создать аккаунт</h2>
            <label>Имя<input class="input" name="name" required minlength="2" maxlength="24"></label>
            <label>Email<input class="input" type="email" name="email" required></label>
            <label>Пароль<input class="input" name="password" required minlength="6" placeholder="минимум 6 символов"></label>
            <label>Роль<select class="input" name="role">${Object.entries(ROLE).map(([k, r]) => `<option value="${k}">${r.name}</option>`).join('')}</select></label>
            <label>Группа<input class="input" name="group" maxlength="20"></label>
            <button class="btn btn-primary"><i class="fa-solid fa-plus"></i> Создать</button></form>
          <div class="cb-card"><h2 class="section-title" style="margin-top:0"><i class="fa-solid fa-server text-cyan-400"></i> Система</h2><div id="a-system"></div></div>
        </div>
      </div>
    </section>`,

  async mount(root) {
    const act = async (fn, ok) => { try { await fn(); if (ok) toast(ok); await loadUsers(); await loadStats(); } catch (e) { toast(e.message, 'err'); } };
    root.addEventListener('change', (e) => {
      const r = e.target.closest('[data-role]');
      if (r) act(() => api.call('admin_set_role', { id: r.dataset.role, role: r.value }), 'Роль изменена');
    });
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-block]');
      if (b) act(() => api.call('admin_block', { id: b.dataset.block, blocked: b.dataset.v === '1' }), b.dataset.v === '1' ? 'Пользователь заблокирован' : 'Разблокирован');
      const rs = e.target.closest('[data-reset]');
      if (rs && confirm('Сбросить весь прогресс Академии этого пользователя?')) act(() => api.call('admin_reset_progress', { id: rs.dataset.reset }), 'Прогресс сброшен');
      const d = e.target.closest('[data-del]');
      if (d && confirm('Удалить пользователя навсегда?')) act(() => api.call('admin_delete', { id: d.dataset.del }), 'Пользователь удалён');
    });
    let t;
    $('a-q').addEventListener('input', () => { clearTimeout(t); t = setTimeout(loadUsers, 250); });
    $('a-role').addEventListener('change', loadUsers);
    $('a-create').addEventListener('submit', (e) => {
      e.preventDefault();
      act(async () => { await api.call('admin_create', Object.fromEntries(new FormData(e.target))); e.target.reset(); }, 'Аккаунт создан');
    });
    await Promise.all([loadStats(), loadUsers()]);
  },
};

export default AdminPage;
