/** Полоса «вы VS соперник» над заданием в дуэли: счёт и прогресс обоих игроков. */
import { $, esc } from '../../utils/dom.js';

export const DuelBarTemplate = () => `
  <div id="duel-bar" class="duel-bar hidden-i">
    <div class="duel-side me"><span class="sc" id="duel-me-sc">0</span><div class="cb-grow"><div class="nm" id="duel-me-nm">Вы</div><div class="duel-pips" id="duel-me-pips"></div></div></div>
    <div class="duel-vs">VS</div>
    <div class="duel-side op"><span class="sc" id="duel-op-sc">0</span><div class="cb-grow"><div class="nm" id="duel-op-nm">Соперник</div><div class="duel-pips" id="duel-op-pips" style="justify-content:flex-end"></div></div></div>
  </div>`;

export function renderDuelBar(rows, myId) {
  const me = rows.find((r) => r.id === myId);
  const op = rows.find((r) => r.id !== myId);
  const pips = (row) => (row ? row.history.map((h, k) => `<span class="duel-pip ${h || ''} ${k === row.progress && !row.finished && !h ? 'active' : ''}"></span>`).join('') : '');
  if (me) { $('duel-me-nm').textContent = `${me.name} (вы)`; $('duel-me-sc').textContent = me.score; $('duel-me-pips').innerHTML = pips(me); }
  if (op) { $('duel-op-nm').textContent = `${op.bot ? '🤖 ' : ''}${op.name}${op.online ? '' : ' · не в сети'}`; $('duel-op-sc').textContent = op.score; $('duel-op-pips').innerHTML = pips(op); }
  else { $('duel-op-nm').innerHTML = `<span class="cb-muted">${esc('ждём соперника…')}</span>`; }
}
