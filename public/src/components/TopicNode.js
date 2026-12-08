/** Узел темы на карте курса: кольцо прогресса, номер, статус (пройдена / следующая / закрыта). */
import { esc } from '../utils/dom.js';

export function TopicNode(t, i, nextIdx) {
  const p = t.progress;
  const cls = [i % 2 ? 'right' : '', p.complete ? 'done' : '', i === nextIdx && !t.locked ? 'next' : '', t.locked ? 'locked' : ''].join(' ');
  return `<div class="map-node ${cls}" tabindex="0" role="button" data-i="${i}" data-topic="${t.id}" data-locked="${t.locked ? 1 : ''}">
    <div class="orb">
      <div class="ring" style="background: conic-gradient(${p.complete ? '#00FF66' : '#00F0FF'} ${p.pct * 3.6}deg, rgba(0,240,255,.12) 0)"></div>
      <div class="core"><i class="fa-solid ${t.locked ? 'fa-lock' : t.icon}"></i></div>
      <span class="num">${t.n}</span>
    </div>
    <div class="info">
      <h3>${esc(t.title)}</h3>
      <p>${t.locked ? 'Откроется после прохождения предыдущей темы' : esc(t.goal)}</p>
      <div class="meta">
        <span class="meta-pill ${p.lesson ? 'ok' : ''}">${p.lesson ? '✓ ' : ''}теория</span>
        <span class="meta-pill ${p.quiz === p.quizTotal ? 'ok' : ''}">квиз ${p.quiz}/${p.quizTotal}</span>
        <span class="meta-pill ${p.solved === p.tasksTotal ? 'ok' : ''}">задачи ${p.solved}/${p.tasksTotal}</span>
        ${t.level === 'advanced' ? '<span class="meta-pill" style="border-color:#B794FF;color:#E3D8FF">★ продвинутый</span>' : ''}
        ${i === nextIdx && !t.locked ? '<span class="meta-pill" style="border-color:#00F0FF;color:#fff">▶ дальше</span>' : ''}
      </div>
    </div>
  </div>`;
}

export default TopicNode;
