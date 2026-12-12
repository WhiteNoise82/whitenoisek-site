(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  const STR = {
    en: { open: 'Open menu', close: 'Close menu', copied: 'Copied', failed: 'Copy failed' },
    ja: { open: 'メニューを開く', close: 'メニューを閉じる', copied: 'コピーしました', failed: 'コピーできませんでした' },
    ko: { open: '메뉴 열기', close: '메뉴 닫기', copied: '복사했어요', failed: '복사 실패' }
  };
  const T = STR[root.lang.slice(0, 2)] || STR.ko;

  /* ---------- hero entrance + counters ---------- */
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('is-in')));

  const ease = (t) => 1 - Math.pow(2, -10 * t);
  document.querySelectorAll('[data-count]').forEach((el) => {
    const to = +el.dataset.count;
    if (reduce) { el.textContent = to; return; }
    el.textContent = '0';
    const start = performance.now() + 500;
    const dur = 1500;
    const tick = (now) => {
      const p = Math.min(1, Math.max(0, (now - start) / dur));
      el.textContent = Math.round(ease(p) * to);
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  /* ---------- nav ---------- */
  const nav = document.querySelector('[data-nav]');
  const onScroll = () => nav.classList.toggle('is-solid', scrollY > 24);
  onScroll();
  addEventListener('scroll', onScroll, { passive: true });

  const btn = document.querySelector('.menu-btn');
  const menu = document.getElementById('mmenu');
  const isOpen = () => menu.classList.contains('is-open');
  const setMenu = (open, { restoreFocus = true } = {}) => {
    btn.setAttribute('aria-expanded', String(open));
    btn.querySelector('.menu-label').textContent = open ? T.close : T.open;
    menu.classList.toggle('is-open', open);
    menu.inert = !open;
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) menu.querySelector('.mmenu-close').focus({ preventScroll: true });
    else if (restoreFocus) btn.focus({ preventScroll: true });
  };
  btn.addEventListener('click', () => setMenu(!isOpen()));
  menu.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) setMenu(false);
    else if (e.target.closest('a')) setMenu(false, { restoreFocus: false });
  });
  addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    if (e.key === 'Escape') { setMenu(false); return; }
    if (e.key === 'Tab') {
      const f = [...menu.querySelectorAll('.mmenu-panel a, .mmenu-panel button')];
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  matchMedia('(min-width: 901px)').addEventListener('change', (e) => { if (e.matches && isOpen()) setMenu(false, { restoreFocus: false }); });

  /* ---------- copy e-mail ---------- */
  document.querySelectorAll('[data-copy]').forEach((b) => {
    const label = b.textContent;
    b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = T.copied; }
      catch { b.textContent = T.failed; }
      setTimeout(() => (b.textContent = label), 1800);
    });
  });

  /* ---------- path progress (scroll moment inside its own section) ---------- */
  const path = document.querySelector('[data-path]');
  const fill = path && path.querySelector('.track-fill');
  if (fill) {
    if (reduce) fill.style.setProperty('--p', 1);
    else {
      const upd = () => {
        const r = path.getBoundingClientRect();
        const vh = innerHeight;
        const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height * 0.75)));
        fill.style.setProperty('--p', p.toFixed(3));
      };
      upd();
      addEventListener('scroll', upd, { passive: true });
      addEventListener('resize', upd);
    }
  }

  /* ---------- rows at the reading line: rules underline, pipe bar (scroll), or under the pointer ---------- */
  const readingLine = (rows, keep = false) => {
    if (!rows.length) return;
    let current = null, ticking = false;
    const setOn = (li) => {
      if (li === current) return;
      if (current) current.classList.remove('is-on');
      current = li;
      if (li) li.classList.add('is-on');
    };
    const pick = () => {
      ticking = false;
      const vh = innerHeight, line = vh * 0.55;
      let best = null, bestD = Infinity;
      for (const li of rows) {
        const r = li.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) continue;
        const d = Math.abs(r.top + r.height / 2 - line);
        if (d < bestD) { bestD = d; best = li; }
      }
      const hit = best && bestD < vh * 0.3 ? best : null;
      if (hit || !keep) setOn(hit);
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(pick); } }, { passive: true });
    addEventListener('resize', pick);
    rows.forEach((li) => li.addEventListener('pointerenter', () => setOn(li)));
    if (keep) setOn(rows[0]);
    pick();
  };
  readingLine([...document.querySelectorAll('.rules li, .aitl li')]);
  readingLine([...document.querySelectorAll('.pipe-list li')], true); // always one bar: starts on 01, stays on the last row it reached

  /* ---------- scroll stand-in for hover: buttons, cards, photo, mail light up near the middle ---------- */
  const bandEls = [...document.querySelectorAll('main .btn, main .card, main .sheet, main .mail, main .link')];
  if (bandEls.length) {
    let bandTick = false;
    const band = () => {
      bandTick = false;
      const vh = innerHeight;
      for (const el of bandEls) {
        const r = el.getBoundingClientRect();
        const c = r.top + r.height / 2;
        el.classList.toggle('is-on', c > vh * 0.3 && c < vh * 0.7);
      }
    };
    addEventListener('scroll', () => { if (!bandTick) { bandTick = true; requestAnimationFrame(band); } }, { passive: true });
    addEventListener('resize', () => { if (scrollY > 0) band(); });
  }

  /* ---------- pipe rail length ---------- */
  const rail = document.querySelector('.pipe-rail');
  if (rail) {
    const setRail = () => rail.style.setProperty('--rail-h', rail.offsetHeight + 'px');
    setRail(); addEventListener('resize', setRail);
  }

  /* ---------- hero: Doppler lidar field ----------
     Fine particles drift with the wind (the "white noise").
     Laser beams sweep in a conical scan; particles crossing a beam light up,
     warm when they move away from the lidar, cool when they come closer. */
  const canvas = document.querySelector('[data-lidar]');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, dpr = 1, parts = [], t = 0, last = 0, raf = 0, visible = true;
  const origin = { x: 0, y: 0 };
  const pointer = { x: 0, y: 0, on: false, k: 0 };
  const pulses = [];
  let pulseClock = 0;

  const rnd = (a, b) => a + Math.random() * (b - a);
  const wind = (x, y, tt) => {
    const s = 0.0017;
    const u = 0.62 + 0.34 * Math.sin(y * s * 1.3 + tt * 0.21) + 0.22 * Math.cos((x + y) * s * 0.8 - tt * 0.17);
    const v = 0.20 * Math.sin(x * s * 1.1 - tt * 0.23) + 0.16 * Math.cos(y * s * 2.1 + tt * 0.13 + x * s * 0.4);
    return [u, v];
  };
  const spawn = (anywhere) => {
    const z = Math.pow(Math.random(), 1.7) * 0.85 + 0.15;
    return { x: anywhere ? rnd(0, w) : rnd(-40, -4), y: rnd(0, h), z, glow: 0, dop: 0, vx: 0, vy: 0 };
  };
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = Math.max(1, r.width); h = Math.max(1, r.height);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const narrow = w < 700;
    const mid = w >= 700 && w < 900;
    const vh = Math.min(h, window.innerHeight || h);
    origin.x = narrow ? w * 0.70 : mid ? w * 0.64 : w * 0.76;
    origin.y = narrow ? vh * 0.36 : mid ? vh * 0.40 : h * 0.93;
    const n = Math.min(narrow ? 1100 : 2800, Math.round((w * h) / (narrow ? 560 : 480)));
    parts = Array.from({ length: n }, () => spawn(true));
    bokeh = Array.from({ length: narrow ? 14 : 34 }, () => ({ x: rnd(0, w), y: rnd(0, h), r: rnd(3, 11), a: rnd(0.025, 0.09), s: rnd(0.15, 0.5) }));
  };
  let bokeh = [];

  const beamsAt = (tt) => {
    const narrow = w < 900;
    const base = narrow ? -Math.PI * 0.60 : -Math.PI * 0.62; // pointing up and to the left
    const spread = narrow ? 0.40 : 0.30;
    const out = [];
    for (let i = 0; i < 4; i++) {
      const phi = tt * 0.32 + i * Math.PI / 2;
      const a = base + spread * Math.cos(phi);
      const front = 0.5 + 0.5 * Math.sin(phi); // nearer beam looks brighter
      out.push({ a, dx: Math.cos(a), dy: Math.sin(a), b: 0.30 + 0.70 * front });
    }
    if (pointer.k > 0.01) {
      const a = Math.atan2(pointer.y - origin.y, pointer.x - origin.x);
      out.push({ a, dx: Math.cos(a), dy: Math.sin(a), b: pointer.k, focus: true });
    }
    return out;
  };

  const PASSES = [[54, 0.020, '255,96,60'], [18, 0.055, '255,110,72'], [5, 0.16, '255,160,120'], [1.3, 0.85, '255,238,228']];
  const drawBeam = (bm) => {
    const L = Math.hypot(w, h) * 1.05;
    const ex = origin.x + bm.dx * L, ey = origin.y + bm.dy * L;
    const a = bm.b;
    for (let i = 0; i < PASSES.length; i++) {
      const [lw, al, c] = PASSES[i];
      const g = ctx.createLinearGradient(origin.x, origin.y, ex, ey);
      g.addColorStop(0, `rgba(${c},${al * a})`);
      g.addColorStop(0.3, `rgba(${c},${al * 0.5 * a})`);
      g.addColorStop(0.75, `rgba(255,90,54,${al * 0.12 * a})`);
      g.addColorStop(1, 'rgba(255,90,54,0)');
      ctx.strokeStyle = g; ctx.lineWidth = lw;
      ctx.beginPath(); ctx.moveTo(origin.x, origin.y); ctx.lineTo(ex, ey); ctx.stroke();
    }
  };
  const drawHaze = (beams) => {
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < Math.min(4, beams.length); i++) { lo = Math.min(lo, beams[i].a); hi = Math.max(hi, beams[i].a); }
    const L = Math.hypot(w, h) * 0.95;
    const g = ctx.createRadialGradient(origin.x, origin.y, 0, origin.x, origin.y, L);
    g.addColorStop(0, 'rgba(255,120,80,0.05)');
    g.addColorStop(0.35, 'rgba(255,90,54,0.016)');
    g.addColorStop(1, 'rgba(255,90,54,0)');
    ctx.fillStyle = g;
    const margins = [-0.06, 0.02, 0.10, 0.2];
    for (let i = 0; i < margins.length; i++) {
      const m = margins[i];
      ctx.beginPath(); ctx.moveTo(origin.x, origin.y); ctx.arc(origin.x, origin.y, L, lo - m, hi + m); ctx.closePath(); ctx.fill();
    }
  };

  const step = (dt, draw) => {
    t += dt;
    pointer.k += ((pointer.on ? 1 : 0) - pointer.k) * Math.min(1, dt * 3);
    const beams = beamsAt(t);
    const k = dt * 60;

    if (draw) {
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      drawHaze(beams);
      for (let i = 0; i < bokeh.length; i++) {
        const b = bokeh[i];
        b.x += b.s * k * 0.6; if (b.x - b.r > w) { b.x = -b.r; b.y = rnd(0, h); }
        ctx.fillStyle = `rgba(230,232,236,${b.a})`;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
      }
      beams.forEach(drawBeam);
      // emitted pulses
      pulseClock += dt;
      if (pulseClock > 0.55) { pulseClock = 0; const bi = Math.floor(Math.random() * Math.min(4, beams.length)); pulses.push({ i: bi, d: 0 }); }
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i]; p.d += dt * 520;
        const bm = beams[p.i]; if (!bm || p.d > Math.hypot(w, h)) { pulses.splice(i, 1); continue; }
        const px = origin.x + bm.dx * p.d, py = origin.y + bm.dy * p.d;
        const fade = Math.max(0, 1 - p.d / (Math.hypot(w, h) * 0.8));
        const tl = 26;
        const gp = ctx.createLinearGradient(px - bm.dx * tl, py - bm.dy * tl, px, py);
        gp.addColorStop(0, 'rgba(255,200,170,0)');
        gp.addColorStop(1, `rgba(255,235,225,${0.85 * fade * bm.b})`);
        ctx.strokeStyle = gp; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(px - bm.dx * tl, py - bm.dy * tl); ctx.lineTo(px, py); ctx.stroke();
      }
    }

    // particles
    const dim = [[], [], []];
    const lit = [];
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      const [u, v] = wind(p.x, p.y, t);
      const sp = 0.45 + 0.9 * p.z;
      p.vx = u * sp; p.vy = v * sp;
      p.x += p.vx * k; p.y += p.vy * k;
      if (p.x > w + 20 || p.y < -30 || p.y > h + 30) { Object.assign(p, spawn(false)); continue; }
      const rx = p.x - origin.x, ry = p.y - origin.y;
      for (let j = 0; j < beams.length; j++) {
        const bm = beams[j];
        const along = rx * bm.dx + ry * bm.dy;
        if (along <= 0) continue;
        const perp = Math.abs(rx * bm.dy - ry * bm.dx);
        const thr = 3 + 6 * p.z + (bm.focus ? 3 : 0);
        if (perp < thr) {
          const s = (1 - perp / thr) * bm.b;
          if (s > p.glow) { p.glow = s; p.dop = (p.vx * bm.dx + p.vy * bm.dy); }
        }
      }
      p.glow *= Math.pow(0.935, k);
      if (!draw) continue;
      if (p.glow > 0.03) lit.push(p);
      else dim[p.z < 0.4 ? 0 : p.z < 0.7 ? 1 : 2].push(p);
    }
    if (!draw) return;

    ctx.globalCompositeOperation = 'source-over';
    const alphas = [0.22, 0.36, 0.58];
    for (let b = 0; b < 3; b++) {
      ctx.fillStyle = `rgba(222,226,232,${alphas[b]})`;
      ctx.beginPath();
      const arr = dim[b];
      for (let i = 0; i < arr.length; i++) {
        const p = arr[i]; const s = 0.6 + 1.3 * p.z;
        ctx.rect(p.x, p.y, s, s);
      }
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < lit.length; i++) {
      const p = lit[i];
      const g = p.glow;
      const warm = p.dop >= 0;
      const c = warm ? '255,120,80' : '150,205,255';
      const tail = 3 + 10 * g;
      const n = Math.hypot(p.vx, p.vy) || 1;
      ctx.fillStyle = `rgba(${c},${0.16 * g})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, 2 + 6 * g * p.z, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = `rgba(${c},${0.9 * g})`;
      ctx.lineWidth = 0.9 + 1.5 * p.z;
      ctx.beginPath(); ctx.moveTo(p.x - (p.vx / n) * tail, p.y - (p.vy / n) * tail); ctx.lineTo(p.x, p.y); ctx.stroke();
      ctx.fillStyle = `rgba(255,250,244,${g})`;
      const s = 1.2 + 1.8 * p.z * g;
      ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
    }
    // the instrument
    const og = ctx.createRadialGradient(origin.x, origin.y, 0, origin.x, origin.y, 140);
    og.addColorStop(0, 'rgba(255,236,226,.9)');
    og.addColorStop(0.06, 'rgba(255,170,130,.55)');
    og.addColorStop(0.3, 'rgba(255,100,64,.16)');
    og.addColorStop(1, 'rgba(255,90,54,0)');
    ctx.fillStyle = og;
    ctx.beginPath(); ctx.arc(origin.x, origin.y, 140, 0, Math.PI * 2); ctx.fill();
    const fl = ctx.createLinearGradient(origin.x - 180, origin.y, origin.x + 180, origin.y);
    fl.addColorStop(0, 'rgba(255,120,80,0)'); fl.addColorStop(0.5, 'rgba(255,200,170,.35)'); fl.addColorStop(1, 'rgba(255,120,80,0)');
    ctx.fillStyle = fl; ctx.fillRect(origin.x - 180, origin.y - 0.75, 360, 1.5);
    ctx.globalCompositeOperation = 'source-over';
  };

  const frame = (now) => {
    raf = 0;
    if (!visible || document.hidden) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    step(dt, true);
    raf = requestAnimationFrame(frame);
  };
  const start = () => { if (!raf && !reduce) { last = 0; raf = requestAnimationFrame(frame); } };

  resize();
  if (reduce) {
    for (let i = 0; i < 160; i++) step(1 / 60, false);
    step(1 / 60, true);
  } else {
    for (let i = 0; i < 90; i++) step(1 / 60, false);
    start();
  }
  requestAnimationFrame(() => canvas.classList.add('is-on'));

  let rt = 0;
  addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => { resize(); for (let i = 0; i < 60; i++) step(1 / 60, false); if (reduce) step(1 / 60, true); }, 120);
  });
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) start(); }, { threshold: 0 }).observe(canvas);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });

  const hero = canvas.parentElement;
  const mouse = { x: 0, y: 0, inside: false };
  const aim = () => {
    const r = canvas.getBoundingClientRect();
    if (mouse.inside) {
      // the page moved under a still mouse: re-aim from the same screen point
      pointer.x = mouse.x - r.left; pointer.y = mouse.y - r.top;
      pointer.on = pointer.y < origin.y - 20;
      return;
    }
    // no mouse on the hero (touch, or wheel only): the beam sweeps with the scroll
    const p = Math.min(1, Math.max(0, -r.top / (r.height * 0.7)));
    if (p < 0.01 || r.bottom <= 0) { pointer.on = false; return; }
    pointer.x = w * (0.10 + 0.50 * p);
    pointer.y = Math.max(8, (origin.y - 20) * (0.15 + 0.45 * p));
    pointer.on = true;
  };
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    hero.addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.inside = true; aim(); });
    hero.addEventListener('pointerleave', () => { mouse.inside = false; pointer.on = false; });
  }
  let aimTick = false;
  addEventListener('scroll', () => { if (!aimTick) { aimTick = true; requestAnimationFrame(() => { aimTick = false; aim(); }); } }, { passive: true });
})();
