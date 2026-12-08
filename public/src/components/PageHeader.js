/** Переиспользуемый компонент PageHeader. */

/** Заголовок раздела страницы. */
export const PageHeader = (kicker, title, sub = '', actions = '') => `
  <div class="page-head">
    <div><div class="cb-kicker">${kicker}</div><h1 class="cb-h1 page-title">${title}</h1>${sub ? `<p class="cb-sub">${sub}</p>` : ''}</div>
    ${actions ? `<div class="page-actions">${actions}</div>` : ''}
  </div>`;

export default PageHeader;
