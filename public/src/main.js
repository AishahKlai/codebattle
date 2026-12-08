/**
 * Точка входа фронтенда (F. application → main).
 *   1. подключаемся к серверу и восстанавливаем вход по токену;
 *   2. один раз за сессию показываем «загрузку системы» (необычный вход);
 *   3. запускаем маршрутизатор.
 */
import api from './services/api.js';
import auth from './services/auth.js';
import S from './state/store.js';
import { session } from './services/storage.js';
import { startRouter, reload, currentRoute } from './routing/router.js';
import routes from './routing/routes.js';
import { MainLayout } from './layouts/index.js';
import { initModal } from './components/Modal.js';
import { initLangPicker } from './components/LangPicker.js';
import { runBoot } from './components/BootScreen.js';
import { initAntiCheat } from './utils/antiCheat.js';

async function main() {
  initModal();
  initLangPicker();
  initAntiCheat();
  auth.init();
  api.connect();

  // push «matched» может прийти раньше, чем откроется страница битвы — запоминаем
  api.on('matched', (d) => { S.lastPush.matched = d; });

  // смена роли/выход/вход → обновить навигацию
  auth.onChange(() => MainLayout.refresh());
  document.addEventListener('cb:xp', () => MainLayout.refresh());
  // смена языка → перерисовать страницы, которые от него зависят
  document.addEventListener('cb:lang', () => {
    MainLayout.refresh();
    const r = currentRoute();
    if (r && ['home', 'academy', 'arena', 'profile'].includes(r.route.name)) reload();
    if (r && r.route.name === 'topic') history.pushState(null, '', '/academy'), reload();
  });

  if (!session.get('cb_booted')) {
    session.set('cb_booted', 1);
    await runBoot();
  } else {
    await auth.ready();
  }
  await startRouter(routes);
}

main();
