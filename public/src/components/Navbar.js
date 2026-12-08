/** Верхняя навигация: ссылки зависят от роли пользователя. */
import auth from '../services/auth.js';
import S from '../state/store.js';
import { esc } from '../utils/dom.js';
import { langLabel, LANG, ROLE } from '../utils/lang.js';

export function navLinks(user) {
  if (!user) return [];
  const links = [
    { href: '/', icon: 'fa-house', text: 'Главная' },
    { href: '/academy', icon: 'fa-graduation-cap', text: 'Академия' },
    { href: '/arena', icon: 'fa-khanda', text: 'Арена' },
    { href: '/profile', icon: 'fa-id-card', text: 'Профиль' },
  ];
  if (user.role === 'teacher' || user.role === 'admin') links.push({ href: '/teacher', icon: 'fa-chalkboard-user', text: 'Преподаватель' });
  if (user.role === 'admin') links.push({ href: '/admin', icon: 'fa-user-shield', text: 'Админ' });
  return links;
}

export function Navbar(pathname) {
  const user = auth.user;
  const active = (href) => (href === '/' ? pathname === '/' : pathname.startsWith(href));
  const links = navLinks(user).map((l) => `<a href="${l.href}" data-link class="nav-link ${active(l.href) ? 'active' : ''}"><i class="fa-solid ${l.icon}"></i><span>${l.text}</span></a>`).join('');
  return `
  <header class="navbar">
    <a href="/" data-link class="nav-brand" title="На главную">
      <span class="w-2.5 h-2.5 bg-emerald-400 rounded-full animate-ping"></span>
      <span class="nav-logo"><i class="fa-solid fa-terminal text-emerald-400"></i> CODEBATTLE</span>
    </a>
    ${user ? `<nav class="nav-links" id="nav-links">${links}</nav>` : ''}
    <div class="nav-right">
      ${user ? `
        <span class="hdr-chip ${LANG[S.lang].cls}" data-act="pick-lang" title="Сменить язык">${langLabel(S.lang)}</span>
        <span class="hdr-chip hdr-xp hide-sm ${S.xp ? '' : 'hidden-i'}" id="nav-xp" title="Опыт в Академии"><i class="fa-solid fa-star"></i> <b>${S.xp}</b> XP</span>
        <span class="net-chip hide-md">LINK: <span id="net-status" class="text-emerald-400">ONLINE</span></span>
        <div class="user-menu">
          <button class="user-btn" data-act="user-menu"><i class="fa-solid ${ROLE[user.role].icon}"></i> <span class="hide-sm">${esc(user.name)}</span> <i class="fa-solid fa-chevron-down text-[10px]"></i></button>
          <div class="user-drop hidden-i" id="user-drop">
            <div class="px-3 py-2 text-xs"><b class="text-cyan-100">${esc(user.name)}</b><br><span class="cb-muted">${esc(user.email)}</span><br><span class="role-badge ${ROLE[user.role].cls}" style="margin-top:6px">${ROLE[user.role].name}</span></div>
            <a href="/profile" data-link><i class="fa-solid fa-id-card"></i> Профиль</a>
            <button data-act="logout"><i class="fa-solid fa-right-from-bracket"></i> Выйти</button>
          </div>
        </div>
        <button class="burger" data-act="burger" aria-label="Меню"><i class="fa-solid fa-bars"></i></button>`
      : `<span class="net-chip hide-md">LINK: <span id="net-status" class="text-amber-400">CONNECTING</span></span>
         <a href="/login" data-link class="btn btn-ghost btn-sm">Войти</a><a href="/register" data-link class="btn btn-primary btn-sm">Регистрация</a>`}
    </div>
  </header>`;
}
