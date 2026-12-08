/** Карточка практической задачи в теме. */
import { esc } from '../utils/dom.js';

export function TaskTile(x, locked) {
  return `<div class="task-tile ${x.solved ? 'solved' : ''} ${locked ? 'locked' : ''}" data-task="${x.id}">
    <div class="ic"><i class="fa-solid ${locked ? 'fa-lock' : x.solved ? 'fa-check' : 'fa-code'}"></i></div>
    <div class="cb-grow no-copy"><div class="font-bold text-cyan-100">${esc(x.title)}</div><div class="text-xs cb-muted truncate">${esc(x.description)}</div></div>
    ${x.attempts ? `<span class="cb-tag text-cyan-500" title="Отправок решения">${x.attempts} попыт.</span>` : ''}
    <span class="cb-tag text-amber-400">+${x.xp} XP</span>
    <span class="btn btn-ghost btn-sm">${locked ? 'Закрыто' : x.solved ? 'Ещё раз' : 'Решить'} <i class="fa-solid fa-arrow-right"></i></span>
  </div>`;
}

export default TaskTile;
