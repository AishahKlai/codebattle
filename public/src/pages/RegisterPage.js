/**
 * Регистрация студента по email. Роль преподавателя назначает администратор.
 * Справа — подсказка с демо-аккаунтами: клик по карточке сразу входит,
 * чтобы проверяющий мог открыть сайт по ссылке и посмотреть все роли.
 */
import api from '../services/api.js';
import auth from '../services/auth.js';
import sound from '../services/sound.js';
import { navigate } from '../routing/router.js';
import { $, esc } from '../utils/dom.js';
import { ROLE } from '../utils/lang.js';
import { toast } from '../components/Toast.js';

const safeNext = (query) => (query && query.next && query.next.startsWith('/') && !query.next.startsWith('//') ? query.next : null);

const RegisterPage = {
  title: 'Регистрация',
  layout: 'auth',
  render: ({ query } = {}) => {
    const next = safeNext(query);
    return `
    <div class="auth-wrap">
      <div class="auth-card cb-card">
        <div class="cb-kicker"><i class="fa-solid fa-user-plus text-emerald-400"></i> новый агент</div>
        <h1 class="cb-h1 auth-title">Регистрация</h1>
        <p class="cb-sub">Аккаунт студента: Академия, Арена, рейтинг. Преподавателей назначает администратор.</p>
        <form id="reg-form" class="auth-form">
          <label>Имя (позывной)<input class="input" name="name" maxlength="24" minlength="2" required placeholder="Например, Данияр"></label>
          <label>Email<input class="input" type="email" name="email" required placeholder="name@mail.kz" autocomplete="username"></label>
          <label>Группа <span class="cb-muted">(необязательно)</span><input class="input" name="group" maxlength="20" placeholder="ИС-21"></label>
          <label>Пароль<input class="input" type="password" name="password" minlength="6" required placeholder="минимум 6 символов" autocomplete="new-password"></label>
          <label>Повтор пароля<input class="input" type="password" name="password2" minlength="6" required autocomplete="new-password"></label>
          <div id="reg-err" class="form-err"></div>
          <button class="btn btn-primary w-full cb-btn-xl" type="submit"><i class="fa-solid fa-user-plus"></i> Создать аккаунт</button>
        </form>
        <p class="auth-alt">Уже есть аккаунт? <a href="/login${next ? `?next=${encodeURIComponent(next)}` : ''}" data-link class="cb-link">Войти</a></p>
      </div>
      <div class="auth-card cb-card demo-card">
        <div class="cb-kicker"><i class="fa-solid fa-key"></i> быстрый вход без регистрации</div>
        <p class="cb-sub text-xs" style="margin:6px 0 10px">Чтобы посмотреть сайт, нажмите на любой демо-аккаунт: вход выполнится сразу. Логин и пароль указаны под именем, их же можно ввести на странице «Войти».</p>
        <div id="reg-demo-list" class="demo-list"></div>
        <p class="cb-sub text-xs" style="margin:10px 0 0">Студент — Академия и Арена · Преподаватель — групповые битвы и прогресс студентов · Администратор — пользователи и роли.</p>
      </div>
    </div>`;
  },

  async mount(root, { query } = {}) {
    const next = safeNext(query);
    const form = $('reg-form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(form));
      $('reg-err').textContent = '';
      if (fd.password !== fd.password2) { $('reg-err').textContent = 'Пароли не совпадают'; return; }
      try {
        const u = await auth.register({ name: fd.name, email: fd.email, group: fd.group, password: fd.password });
        sound('start');
        toast(`Аккаунт создан. Добро пожаловать, ${u.name}!`);
        navigate(next || '/');
      } catch (err) { $('reg-err').textContent = err.message; sound('wrong'); }
    });

    try {
      const demo = await api.call('auth_demo');
      $('reg-demo-list').innerHTML = demo.map((d) => `
        <button class="demo-item" data-email="${esc(d.email)}" data-pass="${esc(d.password)}">
          <span class="role-badge ${ROLE[d.role].cls}"><i class="fa-solid ${ROLE[d.role].icon}"></i> ${ROLE[d.role].name}</span>
          <span class="cb-grow text-left"><b class="text-cyan-100">${esc(d.name)}</b><br><span class="mono text-[11px] cb-muted">логин: ${esc(d.email)}<br>пароль: ${esc(d.password)}</span></span>
          <i class="fa-solid fa-arrow-right text-cyan-600"></i></button>`).join('');
      root.addEventListener('click', async (e) => {
        const b = e.target.closest('.demo-item');
        if (!b) return;
        try {
          const u = await auth.login(b.dataset.email, b.dataset.pass);
          sound('start');
          toast(`Добро пожаловать, ${u.name}!`);
          navigate(next || auth.home());
        } catch (err) { toast(err.message, 'err'); sound('wrong'); }
      });
    } catch { /* сервер недоступен — форма регистрации всё равно работает */ }
  },
};

export default RegisterPage;
