/** Переиспользуемый компонент StatCard. */
import { esc } from '../utils/dom.js';

/** Карточка-показатель: число + подпись. */
export const StatCard = (label, value, { icon = '', color = '' } = {}) =>
  `<div class="stat-card">${icon ? `<i class="fa-solid ${icon} ${color}"></i>` : ''}<b class="${color}">${value}</b><span>${esc(label)}</span></div>`;

export default StatCard;
