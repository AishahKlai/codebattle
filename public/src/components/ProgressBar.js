/** Переиспользуемый компонент ProgressBar. */

/** Полоса прогресса. */
export const ProgressBar = (pct, cls = '') =>
  `<div class="progress-track ${cls}"><div class="progress-fill" style="width:${Math.max(0, Math.min(100, pct))}%"></div></div>`;

export default ProgressBar;
