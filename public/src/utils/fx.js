/* Анимации фона порталов: «дождь кода» в Академии и «искры» на Арене.
   Рисуются на canvas и останавливаются, когда экран скрыт. */

  const TOKENS = ['print()', 'cout <<', 'System.out', 'for', 'while', 'if', 'def', 'int', 'class', 'return', '{ }', '[i]',
    'n % 2', 'x += 1', 'vector<int>', 'String', 'import', 'len(a)', '#include', 'public', 'void', '&&', '||', '== 0', 'True', 'null'];

  function makeRain(canvas) {
    const ctx = canvas.getContext('2d');
    let w, h, drops = [];
    function resize() {
      const r = canvas.getBoundingClientRect();
      w = canvas.width = Math.max(1, Math.floor(r.width));
      h = canvas.height = Math.max(1, Math.floor(r.height));
      const cols = Math.max(6, Math.floor(w / 70));
      drops = Array.from({ length: cols }, (_, i) => ({ x: (i + Math.random() * 0.6) * (w / cols), y: Math.random() * h,
        v: 0.4 + Math.random() * 1.1, t: TOKENS[(Math.random() * TOKENS.length) | 0], a: 0.25 + Math.random() * 0.6 }));
    }
    function frame() {
      ctx.fillStyle = 'rgba(3,7,18,0.22)';
      ctx.fillRect(0, 0, w, h);
      ctx.font = '13px "JetBrains Mono", monospace';
      for (const d of drops) {
        ctx.fillStyle = `rgba(0,255,102,${d.a})`;
        ctx.fillText(d.t, d.x, d.y);
        d.y += d.v;
        if (d.y > h + 20) { d.y = -10; d.t = TOKENS[(Math.random() * TOKENS.length) | 0]; d.a = 0.25 + Math.random() * 0.6; }
      }
    }
    return { resize, frame };
  }

  function makeSparks(canvas) {
    const ctx = canvas.getContext('2d');
    let w, h, parts = [], t = 0;
    function resize() {
      const r = canvas.getBoundingClientRect();
      w = canvas.width = Math.max(1, Math.floor(r.width));
      h = canvas.height = Math.max(1, Math.floor(r.height));
      parts = Array.from({ length: Math.max(30, Math.floor(w / 12)) }, spawn);
    }
    function spawn() {
      return { x: Math.random() * w, y: h + Math.random() * h, v: 0.5 + Math.random() * 1.6, r: 0.6 + Math.random() * 1.8,
               drift: (Math.random() - 0.5) * 0.6, hue: Math.random() < 0.8 ? '255,0,85' : '0,240,255' };
    }
    function frame() {
      t += 0.016;
      ctx.fillStyle = 'rgba(3,7,18,0.25)';
      ctx.fillRect(0, 0, w, h);
      // «скрещенные клинки» — две пульсирующие диагонали
      const pulse = 0.12 + 0.08 * Math.sin(t * 2);
      ctx.strokeStyle = `rgba(255,0,85,${pulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(w * 0.2, h * 0.15); ctx.lineTo(w * 0.8, h * 0.85); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w * 0.8, h * 0.15); ctx.lineTo(w * 0.2, h * 0.85); ctx.stroke();
      for (const p of parts) {
        ctx.fillStyle = `rgba(${p.hue},0.85)`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        p.y -= p.v; p.x += p.drift + Math.sin(t + p.y * 0.01) * 0.3;
        if (p.y < -10) Object.assign(p, spawn(), { y: h + 10 });
      }
    }
    return { resize, frame };
  }

  const FX = {
    effects: [], raf: null,
    start() {
      // страница порталов создаётся заново при каждом переходе — пересоздаём эффекты
      this.effects = [];
      const a = document.getElementById('fx-academy');
      const b = document.getElementById('fx-arena');
      if (a) this.effects.push(makeRain(a));
      if (b) this.effects.push(makeSparks(b));
      if (!this._resize) { this._resize = () => this.effects.forEach((e) => e.resize()); window.addEventListener('resize', this._resize); }
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      this.effects.forEach((e) => e.resize());
      cancelAnimationFrame(this.raf);
      const loop = () => { this.effects.forEach((e) => e.frame()); this.raf = requestAnimationFrame(loop); };
      loop();
    },
    stop() { cancelAnimationFrame(this.raf); this.raf = null; },
  };
export default FX;
