/** Вход по email и паролю. Внизу — демо-аккаунты для проверки ролей. */
import api from '../services/api.js';
import auth from '../services/auth.js';
import sound from '../services/sound.js';
import { navigate } from '../routing/router.js';
import { $, esc } from '../utils/dom.js';
import { ROLE } from '../utils/lang.js';
import { toast } from '../components/Toast.js';

const LoginPage = {
  title: 'Вход',
  layout: 'auth',
  render: () => `
    <div class="auth-wrap">
      <div class="auth-card cb-card">
        <div class="cb-kicker"><i class="fa-solid fa-shield-halved text-emerald-400"></i> терминал авторизации</div>
        <h1 class="cb-h1 auth-title">Вход в CodeBattle</h1>
        <p class="cb-sub">Войди по email, чтобы сохранить прогресс и сражаться в Арене.</p>
        <form id="login-form" class="auth-form" autocomplete="on">
          <label>Email<input class="input" type="email" name="email" placeholder="name@mail.kz" required autocomplete="username"></label>
          <label>Пароль<input class="input" type="password" name="password" placeholder="••••••" required minlength="6" autocomplete="current-password"></label>
          <div id="login-err" class="form-err"></div>
          <button class="btn btn-primary w-full cb-btn-xl" type="submit"><i class="fa-solid fa-right-to-bracket"></i> Войти</button>
        </form>
        <p class="auth-alt">Нет аккаунта? <a href="/register" data-link class="cb-link">Зарегистрироваться</a></p>
      </div>
      <div class="auth-card cb-card demo-card">
        <div class="cb-kicker"><i class="fa-solid fa-flask"></i> демо-аккаунты для проверки</div>
        <p class="cb-sub text-xs" style="margin:6px 0 10px">Нажми, чтобы подставить. Для проверки на двух компьютерах войди на одном как <b>student</b>, на другом — как <b>student2</b>.</p>
        <div id="demo-list" class="demo-list"></div>
      </div>
    </div>`,

  async mount(root, { query }) {
    const form = $('login-form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      $('login-err').textContent = '';
      try {
        const u = await auth.login(fd.get('email'), fd.get('password'));
        sound('start');
        toast(`Добро пожаловать, ${u.name}!`);
        navigate(query.next && query.next.startsWith('/') ? query.next : auth.home());
      } catch (err) { $('login-err').textContent = err.message; sound('wrong'); }
    });
    try {
      const demo = await api.call('auth_demo');
      $('demo-list').innerHTML = demo.map((d) => `
        <button class="demo-item" data-email="${esc(d.email)}" data-pass="${esc(d.password)}">
          <span class="role-badge ${ROLE[d.role].cls}"><i class="fa-solid ${ROLE[d.role].icon}"></i> ${ROLE[d.role].name}</span>
          <span class="cb-grow text-left"><b class="text-cyan-100">${esc(d.name)}</b><br><span class="mono text-[11px] cb-muted">${esc(d.email)} / ${esc(d.password)}</span></span>
          <i class="fa-solid fa-arrow-right text-cyan-600"></i></button>`).join('');
      root.addEventListener('click', (e) => {
        const b = e.target.closest('.demo-item');
        if (!b) return;
        form.email.value = b.dataset.email;
        form.password.value = b.dataset.pass;
        form.requestSubmit();
      });
    } catch { /* */ }
  },
};

export default LoginPage;
