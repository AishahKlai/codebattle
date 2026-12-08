/** Переиспользуемый компонент Tabs. */

/** Вкладки. tabs = [{id, text, icon}] */
export const Tabs = (tabs, activeId) => `<div class="tabs">${tabs.map((t) =>
  `<button class="tab ${t.id === activeId ? 'active' : ''}" data-tab="${t.id}">${t.icon ? `<i class="fa-solid ${t.icon}"></i> ` : ''}${t.text}</button>`).join('')}</div>`;

export default Tabs;
