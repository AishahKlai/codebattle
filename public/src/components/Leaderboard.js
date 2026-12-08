/** Переиспользуемый компонент Leaderboard. */
import { esc } from '../utils/dom.js';

/** Таблица лидеров: rows = [{name, value, sub}] */
export const Leaderboard = (rows, empty = 'Пока пусто — стань первым!') => (rows.length
  ? rows.map((r, i) => `<div class="lb-row"><span class="pos">${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</span><span class="cb-grow truncate text-cyan-100">${esc(r.name)}</span>${r.value}</div>`).join('')
  : `<div class="cb-muted text-xs py-3 text-center">${esc(empty)}</div>`);

export default Leaderboard;
