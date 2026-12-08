/** 404 — страница не найдена. */
const NotFoundPage = {
  title: 'Не найдено',
  render: () => `
    <section class="w-full max-w-xl mx-auto text-center" style="padding:60px 0">
      <div class="cb-h1 text-glow-pink text-pink-400" style="font-size:5rem">404</div>
      <p class="cb-sub" style="margin:10px 0 20px">Такой страницы нет. Возможно, ссылка устарела.</p>
      <a href="/" data-link class="btn btn-primary"><i class="fa-solid fa-house"></i> На главную</a>
    </section>`,
};
export default NotFoundPage;
