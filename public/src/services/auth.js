/**
 * Вход в аккаунт по email и паролю. Токен хранится в localStorage,
 * при каждом (пере)подключении к серверу вход восстанавливается автоматически.
 */
import api from './api.js';
import { local } from './storage.js';

const listeners = [];
let ready;
let resolveReady;

const auth = {
  user: null,
  token: local.get('cb_token'),

  /** Промис, который выполнится, когда станет известно, вошёл ли пользователь. */
  ready() { return ready; },

  init() {
    ready = new Promise((r) => { resolveReady = r; });
    // первое сообщение после каждого подключения — восстановление сессии
    api.setFirst(() => ({
      t: 'auth_resume', d: { token: this.token },
      resolve: (r) => { this.set(r.user, r.user ? this.token : null); resolveReady && resolveReady(); resolveReady = null; },
      reject: () => { resolveReady && resolveReady(); resolveReady = null; },
    }));
  },

  set(user, token) {
    const changed = (this.user && this.user.id) !== (user && user.id) || (this.user && this.user.role) !== (user && user.role);
    this.user = user;
    this.token = token;
    if (token) local.set('cb_token', token); else local.del('cb_token');
    if (changed) listeners.forEach((fn) => fn(user));
  },

  async login(email, password) {
    const r = await api.call('auth_login', { email, password });
    this.set(r.user, r.token);
    return r.user;
  },
  async register(data) {
    const r = await api.call('auth_register', data);
    this.set(r.user, r.token);
    return r.user;
  },
  async logout() {
    try { await api.call('auth_logout'); } catch { /* */ }
    this.set(null, null);
  },
  updateUser(patch) { this.user = { ...this.user, ...patch }; listeners.forEach((fn) => fn(this.user)); },

  has(...roles) { return !!this.user && (!roles.length || roles.includes(this.user.role)); },
  onChange(fn) { listeners.push(fn); },

  /** Куда вести после входа в зависимости от роли. */
  home() {
    if (!this.user) return '/login';
    if (this.user.role === 'admin') return '/admin';
    if (this.user.role === 'teacher') return '/teacher';
    return '/';
  },
};

export default auth;
