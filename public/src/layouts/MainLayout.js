/**
 * MainLayout — общий каркас всех страниц после входа:
 *   Navbar
 *   CurrentPage  (<main id="page">)
 *   Footer
 */
import { Navbar } from '../components/Navbar.js';
import { Footer } from '../components/Footer.js';
import { openLangPicker } from '../components/LangPicker.js';
import auth from '../services/auth.js';
import api from '../services/api.js';
import { navigate } from '../routing/router.js';
import { $, on, show } from '../utils/dom.js';

let path = '/';

const MainLayout = {
  render(app) {
    app.innerHTML = `
      <div class="fixed inset-0 bg-grid pointer-events-none z-0"></div>
      <div class="fixed inset-0 scanlines z-50"></div>
      <div id="nav-host" class="relative z-30"></div>
      <main id="page" class="page"></main>
      <div id="footer-host" class="relative z-10"></div>`;
    $('footer-host').innerHTML = Footer();
    const nav = $('nav-host');
    on(nav, 'click', '[data-act]', async (el) => {
      const act = el.dataset.act;
      if (act === 'pick-lang') openLangPicker({});
      if (act === 'user-menu') $('user-drop').classList.toggle('hidden-i');
      if (act === 'burger') $('nav-links').classList.toggle('open');
      if (act === 'logout') { await auth.logout(); navigate('/login'); }
    });
    if (!MainLayout._docBound) {
      MainLayout._docBound = true;
      document.addEventListener('click', (e) => {
        if (!e.target.closest('.user-menu')) show('user-drop', false);
        if (e.target.closest('.nav-link')) { const l = $('nav-links'); if (l) l.classList.remove('open'); }
      });
    }
  },
  update(pathname) {
    path = pathname;
    $('nav-host').innerHTML = Navbar(pathname);
  },
  refresh() { if ($('nav-host')) { $('nav-host').innerHTML = Navbar(path); api.syncStatus(); } },
};

export default MainLayout;
