/** Личный кабинет: данные аккаунта, прогресс по 3 языкам, дуэли и битвы, смена пароля. */
import api from '../services/api.js';
import auth from '../services/auth.js';
import { setXp } from '../state/store.js';
import { $, esc, timeAgo } from '../utils/dom.js';
import { LANG, LANG_KEYS, langBadge, roleBadge } from '../utils/lang.js';
import { toast } from '../components/Toast.js';
import { PageHeader } from '../components/PageHeader.js';
import { StatCard } from '../components/StatCard.js';
import { ProgressBar } from '../components/ProgressBar.js';
import { DataTable } from '../components/DataTable.js';
import { EmptyState } from '../components/EmptyState.js';

/** Сетка тем курса (14 базовых + 6 продвинутых): зелёная — пройдена, голубая — в процессе, серая — не начата. Переиспользуется в панели преподавателя. */
export function TopicsGrid(topics) {
  return `<div class="topics-grid">${topics.map((t) => `<span class="tg ${t.complete ? 'ok' : t.pct > 0 ? 'mid' : ''}" title="${t.n}. ${esc(t.title)} — ${t.pct}%${t.attempts ? `, попыток: ${t.attempts}` : ''}">${t.n}</span>`).join('')}</div>`;
}

export function LangProgressCards(progress) {
  return `<div class="lang-cards">${LANG_KEYS.map((l) => {
    const p = progress.langs[l];
    return `<div class="cb-card lang-progress">
      <div class="cb-row">${langBadge(l)}<span class="cb-grow"></span><b class="text-amber-400">${p.xp} XP</b></div>
      <div class="cb-muted text-xs" style="margin:6px 0">${esc(p.rank)} · тем пройдено ${p.topicsDone}/${p.topics.length || 20} · сейчас: ${esc(p.current)}</div>
      ${ProgressBar(Math.round((p.topicsDone / (p.topics.length || 20)) * 100))}
      ${p.topics.length ? TopicsGrid(p.topics) : '<div class="cb-muted text-xs" style="margin-top:8px">Ещё не начат</div>'}
      <div class="cb-muted text-xs" style="margin-top:6px">Задач решено: ${p.tasks} · отправок: ${p.attempts}</div>
    </div>`;
  }).join('')}</div>`;
}

const ProfilePage = {
  title: 'Профиль',
  render: () => `<section class="w-full max-w-6xl mx-auto" id="profile">${PageHeader('личный кабинет', 'Профиль', 'Загрузка…')}</section>`,

  async mount(root) {
    const d = await api.call('profile_get');
    setXp(d.progress.xp);
    const u = d.user;
    $('profile').innerHTML = `
      ${PageHeader('личный кабинет', esc(u.name), `${esc(u.email)} · ${u.group ? `группа ${esc(u.group)} · ` : ''}с нами с ${new Date(u.createdAt).toLocaleDateString('ru-RU')}`, roleBadge(u.role))}
      <div class="stats-row">
        ${StatCard('всего XP', d.progress.xp, { icon: 'fa-star', color: 'text-amber-400' })}
        ${StatCard('тем пройдено', LANG_KEYS.reduce((s, l) => s + d.progress.langs[l].topicsDone, 0), { icon: 'fa-graduation-cap', color: 'text-emerald-400' })}
        ${StatCard('побед в дуэлях', d.duels.wins, { icon: 'fa-crown', color: 'text-pink-400' })}
        ${StatCard('всего дуэлей', d.duels.games, { icon: 'fa-khanda', color: 'text-cyan-300' })}
      </div>
      <h2 class="section-title">Прогресс в Академии</h2>
      ${LangProgressCards(d.progress)}
      <div class="home-two" style="margin-top:16px">
        <div class="cb-card"><h2 class="section-title" style="margin-top:0">Последние дуэли</h2>
          ${d.duelHistory.length ? d.duelHistory.map((x) => {
            const me = x.players.find((p) => p.me), op = x.players.find((p) => !p.me) || { name: '—', score: 0 };
            const res = !x.winner ? 'draw' : x.winnerId === u.id ? 'win' : 'lose';
            return `<div class="news-row"><span class="res-pill ${res}">${{ win: 'Победа', lose: 'Поражение', draw: 'Ничья' }[res]}</span>
              <span class="cb-grow">${me ? me.score : 0} : ${op.score} против ${op.bot ? '🤖 ' : ''}${esc(op.name)}</span>${langBadge(x.lang)}<span class="cb-muted text-xs">${timeAgo(x.date)}</span></div>`;
          }).join('') : EmptyState('Ещё не было дуэлей — загляни на Арену', 'fa-khanda')}</div>
        <div class="cb-card"><h2 class="section-title" style="margin-top:0">Битвы</h2>
          ${DataTable([
            { title: 'Дата', render: (r) => timeAgo(r.date) },
            { title: 'Язык', render: (r) => (LANG[r.lang] ? langBadge(r.lang) : '—') },
            { title: 'Режим', render: (r) => ({ duel: 'Дуэль', solo: 'Соло', group: 'Группа' })[r.mode] || '—' },
            { title: 'Очки', render: (r) => `<b class="text-emerald-400">${r.score}</b>` },
            { title: 'Решено', render: (r) => `${r.solved}/${r.total}` },
          ], d.battles, { empty: 'Ещё не было битв' })}</div>
      </div>
      <div class="home-two" style="margin-top:16px">
        <form class="cb-card auth-form" id="pf-form"><h2 class="section-title" style="margin-top:0">Данные</h2>
          <label>Имя<input class="input" name="name" value="${esc(u.name)}" maxlength="24" required></label>
          <label>Группа<input class="input" name="group" value="${esc(u.group || '')}" maxlength="20"></label>
          <button class="btn btn-primary"><i class="fa-solid fa-floppy-disk"></i> Сохранить</button></form>
        <form class="cb-card auth-form" id="pw-form"><h2 class="section-title" style="margin-top:0">Смена пароля</h2>
          <label>Текущий пароль<input class="input" type="password" name="old" required autocomplete="current-password"></label>
          <label>Новый пароль<input class="input" type="password" name="new" minlength="6" required autocomplete="new-password"></label>
          <button class="btn btn-ghost"><i class="fa-solid fa-key"></i> Изменить пароль</button></form>
      </div>`;
    $('pf-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try { const nu = await api.call('profile_update', Object.fromEntries(new FormData(e.target))); auth.updateUser(nu); toast('Сохранено'); } catch (er) { toast(er.message, 'err'); }
    });
    $('pw-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try { await api.call('profile_password', Object.fromEntries(new FormData(e.target))); e.target.reset(); toast('Пароль изменён'); } catch (er) { toast(er.message, 'err'); }
    });
  },
};

export default ProfilePage;
