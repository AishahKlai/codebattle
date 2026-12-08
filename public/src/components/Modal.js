/** Модальное окно (одно на всё приложение). */
import { $, show } from '../utils/dom.js';

export function openModal(html, { closable = true } = {}) {
  $('modal-box').innerHTML = html;
  $('modal').dataset.closable = closable ? '1' : '';
  show('modal', true);
}
export function closeModal() { show('modal', false); }

export function initModal() {
  $('modal').addEventListener('click', (e) => {
    if (e.target.id === 'modal' && $('modal').dataset.closable) closeModal();
    if (e.target.closest('[data-close]')) closeModal();
  });
}
