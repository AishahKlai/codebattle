/** AuthLayout — каркас страниц входа и регистрации: логотип + форма по центру + короткий подвал. */
const AuthLayout = {
  render(app) {
    app.innerHTML = `
      <div class="fixed inset-0 bg-grid pointer-events-none z-0"></div>
      <div class="fixed inset-0 scanlines z-50"></div>
      <header class="auth-head"><a href="/login" data-link class="nav-logo"><i class="fa-solid fa-terminal text-emerald-400"></i> CODEBATTLE</a>
        <span class="net-chip">LINK: <span id="net-status" class="text-amber-400">CONNECTING</span></span></header>
      <main id="page" class="page"></main>
      <footer class="footer-copy">CODEBATTLE PROTOCOL © 2026 // PYTHON · C++ · JAVA</footer>`;
  },
  update() {},
};
export default AuthLayout;
