/** Подвал сайта. */
export function Footer() {
  return `
  <footer class="site-footer">
    <div class="footer-cols">
      <div><b class="text-glow-blue tracking-widest">CODEBATTLE</b><p>Учись, кодь, соревнуйся. Python · C++ · Java.</p></div>
      <div><span class="cb-kicker">Платформа</span><a href="/academy" data-link>Академия</a><a href="/arena" data-link>Арена</a><a href="/profile" data-link>Профиль</a></div>
      <div><span class="cb-kicker">Помощь</span><a href="/#faq" data-link>Частые вопросы</a><a href="https://github.com" target="_blank" rel="noopener">GitHub проекта</a></div>
    </div>
    <div class="footer-copy">CODEBATTLE PROTOCOL © 2026 // LEARN. CODE. COMPETE.</div>
  </footer>`;
}
