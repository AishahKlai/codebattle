/** Переиспользуемый компонент EmptyState. */
import { esc } from '../utils/dom.js';

/** Пустое состояние списка. */
export const EmptyState = (text, icon = 'fa-inbox') =>
  `<div class="empty-state"><i class="fa-solid ${icon}"></i><div>${esc(text)}</div></div>`;

export default EmptyState;
