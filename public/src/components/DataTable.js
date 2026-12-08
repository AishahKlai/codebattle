/** Переиспользуемый компонент DataTable. */
import { EmptyState } from './EmptyState.js';

/**
 * Таблица данных. columns = [{ title, render(row) → html, cls }]
 * onRow — атрибуты строки (например data-id для клика).
 */
export const DataTable = (columns, rows, { rowAttrs = () => '', empty = 'Нет данных' } = {}) => `
  <div class="table-wrap"><table class="data-table">
    <thead><tr>${columns.map((c) => `<th class="${c.cls || ''}">${c.title}</th>`).join('')}</tr></thead>
    <tbody>${rows.length ? rows.map((r) => `<tr ${rowAttrs(r)}>${columns.map((c) => `<td class="${c.cls || ''}">${c.render(r)}</td>`).join('')}</tr>`).join('')
      : `<tr><td colspan="${columns.length}">${EmptyState(empty)}</td></tr>`}</tbody>
  </table></div>`;

export default DataTable;
