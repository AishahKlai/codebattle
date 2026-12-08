/**
 * Маршрутизатор на History API (адреса без #: /academy/python, /admin …).
 * Сервер на любой неизвестный путь отдаёт index.html, поэтому прямые ссылки работают.
 *
 * Каждая страница — объект:
 *   { title, layout: 'main' | 'auth' | 'bare', render(params) → html, mount(root, params), destroy() }
 * Маршрут: { path: '/academy/:topic', page, auth: true, roles: ['teacher', 'admin'] }
 */
import auth from '../services/auth.js';
import { layouts } from '../layouts/index.js';
import { toast } from '../components/Toast.js';
import api from '../services/api.js';

let routes = [];
let current = null;    // { route, page, params }
let currentLayout = null;

function compile(path) {
  const keys = [];
  const re = new RegExp('^' + path.replace(/\/:([^/]+)/g, (_, k) => { keys.push(k); return '/([^/]+)'; }) + '/?$');
  return { re, keys };
}

function match(pathname) {
  for (const r of routes) {
    const m = pathname.match(r._re.re);
    if (m) return { route: r, params: Object.fromEntries(r._re.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])])) };
  }
  return null;
}

async function render(pathname, search = '') {
  let found = match(pathname) || match('/404');
  const { route } = found;

  // охрана маршрутов: вход и роли
  if (route.auth && !auth.user) {
    return navigate(`/register?next=${encodeURIComponent(pathname + search)}`, { replace: true });
  }
  if (route.guestOnly && auth.user) return navigate(auth.home(), { replace: true });
  if (route.roles && !auth.has(...route.roles)) {
    toast('Эта страница доступна только для ролей: ' + route.roles.join(', '), 'err');
    return navigate(auth.home(), { replace: true });
  }

  if (current && current.page.destroy) { try { current.page.destroy(); } catch (e) { console.error(e); } }
  const page = route.page;
  const params = { ...found.params, query: Object.fromEntries(new URLSearchParams(search)) };
  const layoutName = page.layout || 'main';
  if (currentLayout !== layoutName) {
    layouts[layoutName].render(document.getElementById('app'));
    currentLayout = layoutName;
  }
  layouts[layoutName].update(pathname);
  api.syncStatus();
  // новый элемент страницы: обработчики событий прошлой страницы уходят вместе со старым
  const old = document.getElementById('page');
  const root = old.cloneNode(false);
  old.replaceWith(root);
  root.innerHTML = page.render ? page.render(params) : '';
  root.className = `page page-${route.name || 'x'}`;
  document.title = `${page.title ? page.title + ' · ' : ''}CodeBattle`;
  window.scrollTo(0, 0);
  current = { route, page, params };
  try { await (page.mount && page.mount(root, params)); } catch (e) { console.error(e); toast(e.message, 'err'); }
}

export function navigate(to, { replace = false } = {}) {
  const url = new URL(to, location.origin);
  if (replace) history.replaceState(null, '', url.pathname + url.search);
  else history.pushState(null, '', url.pathname + url.search);
  return render(url.pathname, url.search);
}

export function reload() { return render(location.pathname, location.search); }
export const currentRoute = () => current;

export function startRouter(table) {
  routes = table.map((r) => ({ ...r, _re: compile(r.path) }));
  window.addEventListener('popstate', () => render(location.pathname, location.search));
  // внутренние ссылки <a href="/..." data-link> — без перезагрузки страницы
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-link]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || a.target === '_blank') return;
    e.preventDefault();
    navigate(a.getAttribute('href'));
  });
  return render(location.pathname, location.search);
}
