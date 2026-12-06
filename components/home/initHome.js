// Behaviour for the home page markup. Returns a cleanup function: every timer, observer, animation
// frame and listener it starts is stopped there, so client-side navigation never leaks work.
/* eslint-disable no-shadow */
export default function initHome(root) {
  if (!root) return () => {}
  const ac = new AbortController(), { signal } = ac
  const stops = []
  const setInterval = (f, t) => { const id = window.setInterval(f, t); stops.push(() => window.clearInterval(id)); return id }
  const setTimeout = (f, t) => { const id = window.setTimeout(f, t); stops.push(() => window.clearTimeout(id)); return id }
  const frames = new Set()
  const requestAnimationFrame = (f) => { const id = window.requestAnimationFrame((t) => { frames.delete(id); f(t) }); frames.add(id); return id }
  class ResizeObserver extends window.ResizeObserver { constructor(cb) { super(cb); stops.push(() => this.disconnect()) } }
  class IntersectionObserver extends window.IntersectionObserver { constructor(cb, o) { super(cb, o); stops.push(() => this.disconnect()) } }
  {
  /* place each photo from its data-p="x,y,width" (scene units) */
  for (const el of document.querySelectorAll('[data-p]')) {
    const [x, y, w, d, dx] = el.dataset.p.split(',').map(Number);
    el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.width = w + 'px';
  }
  /* clouds wander: each picks a random spot within its range, glides there at 1.5-3 px a second, rests, picks again */
  {
    const clouds = [...document.querySelectorAll('.cl.drift')];
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ease = t => t * t * (3 - 2 * t);
    const st = clouds.map(el => {
      const r = +el.dataset.p.split(',')[4] || 60, at = (Math.random() * 2 - 1) * r;
      return { el, r, from: at, to: at, t0: 0, dur: 1, bob: Math.random() * 6.3, bs: 24 + Math.random() * 16 };
    });
    const next = (c, now) => {
      c.from = c.to; c.t0 = now + 2000 + Math.random() * 6000;           /* a short pause, like still air */
      let to; do { to = (Math.random() * 2 - 1) * c.r; } while (Math.abs(to - c.from) < c.r * .35);
      c.to = to; c.dur = Math.max(20000, Math.abs(to - c.from) / (1.5 + Math.random() * 1.5) * 1000);   /* about 1.5-3 px a second */
    };
    const place = now => { for (const c of st) {
      const k = Math.min(1, Math.max(0, (now - c.t0) / c.dur));
      if (k >= 1) next(c, now);
      const x = c.from + (c.to - c.from) * ease(k), y = Math.sin(now / 1000 / c.bs * 6.283 + c.bob) * 4;
      c.el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`;
    } };
    let id = 0, seen = true, clock = 0, last = 0;
    const loop = now => { if (last) clock += Math.min(now - last, 50); last = now; place(clock); id = requestAnimationFrame(loop); };
    const run = () => { cancelAnimationFrame(id); id = 0; last = 0; if (seen && !document.hidden) id = requestAnimationFrame(loop); };
    if (clouds.length) {
      st.forEach(c => next(c, -Math.random() * 20000));
      place(0);
      if (!still) {
        new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(clouds[0].closest('.hero'));
        document.addEventListener('visibilitychange', run, { signal });
      }
    }
  }
  /* fit the 1100×640 photo stage to the poster like background-size: cover, anchored to the ground */
  const posters = [...document.querySelectorAll('.poster')];
  function fit() {
    for (const el of posters) {
      const w = el.clientWidth, h = el.clientHeight, sc = Math.max(w / 1100, h / 640);
      const ox = (w - 1100 * sc) / 2, oy = h - 640 * sc;
      el.querySelectorAll('.layer').forEach(l => l.style.transform = `translate(${ox}px,${oy}px) scale(${sc})`);
    }
  }
  fit(); { const ro = new ResizeObserver(fit); posters.forEach((el) => ro.observe(el)); }

  /* torn paper edge for the footer */
  {
    let sd = 21; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    const pts = [];
    for (let x = 0; x <= 1100; x += 3 + r() * 5) {
      const y = 58 + 20 * Math.sin(x / 150 + .8) + 9 * Math.sin(x / 57 + 2) + 4 * Math.sin(x / 19) + (r() - .5) * 5;
      pts.push([x, y]);
    }
    pts.push([1100, pts[pts.length - 1][1]]);
    const line = (dy) => pts.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + (y + dy).toFixed(1)).join('');
    document.getElementById('paper').setAttribute('d', 'M-20 -40H1120V' + pts[pts.length - 1][1].toFixed(1) + line(0).replace(/^M/, 'L').split('L').reverse().filter(Boolean).map(p => 'L' + p).join('') + 'Z');
    document.getElementById('fibers').setAttribute('d', 'M-20 -40H1120V' + (pts[pts.length - 1][1] + 5).toFixed(1) + line(5).replace(/^M/, 'L').split('L').reverse().filter(Boolean).map(p => 'L' + p).join('') + 'Z');
  }

  /* time-based bars: degree progress and the role timeline */
  {
    const m = (v) => { if (v === 'now') { const d = new Date(); return d.getFullYear() * 12 + d.getMonth() + 1; } const [y, mo] = v.split('-').map(Number); return y * 12 + mo - 1; };
    const now = m('now');
    for (const p of document.querySelectorAll('.prog')) {
      const f = m(p.dataset.from), t = m(p.dataset.to), pc = Math.max(0, Math.min(1, (now - f) / (t - f)));
      const i = p.querySelector('i'); requestAnimationFrame(() => requestAnimationFrame(() => i.style.width = (pc * 100).toFixed(1) + '%'));
    }
    const lay = () => { for (const g of document.querySelectorAll('.gantt')) {
      const f = m(g.dataset.from), span = Math.max(1, now - f);
      for (const li of g.children) {
        const a = m(li.dataset.a), b = m(li.dataset.b), bar = li.querySelector('.track i');
        requestAnimationFrame(() => requestAnimationFrame(() => {
          bar.style.left = ((a - f) / span * 100).toFixed(2) + '%';
          bar.style.width = Math.max(3, (b - a) / span * 100).toFixed(2) + '%';
        }));
      }
    } };
    lay();
  }

  /* contact: copy email */
  const b = document.getElementById('copy');
  b.addEventListener('click', () => navigator.clipboard.writeText('isurya2005@gmail.com')
    .then(() => { b.textContent = 'Copied'; setTimeout(() => b.textContent = 'Copy', 1600); })
    .catch(() => { b.textContent = 'Select it above'; }));

  /* contact form: sends through Web3Forms (the same key as suryaprakash.me); if the mail service can't be reached, it offers Gmail */
  {
    const TO = 'isurya2005@gmail.com', KEY = 'sp-contact-draft', AK = '54964161-b264-49f5-a841-40d1d72f878e';
    const f = document.getElementById('cform'), n = document.getElementById('cf-n'), e = document.getElementById('cf-e'), m = document.getElementById('cf-m');
    const btn = document.getElementById('cf-send'), note = document.getElementById('cf-note');
    const v = () => ({ n: n.value.trim(), e: e.value.trim(), m: m.value.trim() });
    const say = (t, cls) => { note.textContent = t; note.className = 'cnote' + (cls ? ' ' + cls : ''); };
    const check = () => { const x = v();
      if (!x.n || !x.e || !x.m) { say('Please fill in your name, email and message.', 'bad'); (x.n ? x.e ? m : e : n).focus(); return null; }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x.e)) { say('That email address doesn’t look right.', 'bad'); e.focus(); return null; }
      return x; };
    let t = 0;
    const save = () => { clearTimeout(t); t = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(v())); } catch (_) {} }, 400); };
    try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d) { n.value = d.n || ''; e.value = d.e || ''; m.value = d.m || ''; } } catch (_) {}
    f.addEventListener('input', save);
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault(); const x = check(); if (!x) return;
      btn.disabled = true; say('Sending…');
      const fd = new FormData(); fd.append('access_key', AK); fd.append('name', x.n); fd.append('email', x.e); fd.append('message', x.m); fd.append('subject', 'Portfolio message from ' + x.n);
      try {
        const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', body: fd }), res = await r.json();
        if (res && res.success) { say('Message sent! I’ll get back to you soon.', 'ok'); f.reset(); try { localStorage.removeItem(KEY); } catch (_) {} }
        else say((res && res.message) || 'Couldn’t send that. Please try again.', 'bad');
      } catch (_) {
        const g = document.createElement('a');
        g.href = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + TO + '&su=' + encodeURIComponent('Portfolio message from ' + x.n) + '&body=' + encodeURIComponent(x.m + '\n\n— ' + x.n + ' (' + x.e + ')');
        g.target = '_blank'; g.rel = 'noopener'; g.textContent = 'send it with Gmail ↗';
        say('Couldn’t reach the mail service from here. Your message is kept: ', 'bad'); note.append(g, ' or email ' + TO + '.');
      } finally { btn.disabled = false; }
    });
  }

  /* GitHub activity: the last year of contributions (from /api/github), drawn as a calendar */
  fetch('/api/github', { signal }).then((r) => r.json()).then((D) => {
    if (!D || !Array.isArray(D.n) || !D.n.length) throw new Error('no data');
    const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const day = (i) => { const [y, mo, d] = D.start.split('-').map(Number); return new Date(y, mo - 1, d + i); };
    const fmt = (dt) => M[dt.getMonth()] + ' ' + dt.getDate();
    const pad0 = day(0).getDay(), all = Math.ceil((pad0 + D.n.length) / 7);
    const wrap = document.getElementById('ghwrap'), gh = document.getElementById('gh'), ghm = document.getElementById('ghm');
    let shown = 0;
    const draw = () => {
      const weeks = Math.max(8, Math.min(all, Math.floor((wrap.clientWidth + 3) / 13)));
      if (weeks === shown) return; shown = weeks;
      const skip = (all - weeks) * 7, pad = skip ? 0 : pad0, from = skip ? skip - pad0 : 0;
      wrap.style.setProperty('--w', weeks);
      let cells = '<i class="e"></i>'.repeat(pad);
      for (let i = from; i < D.n.length; i++) { const c = D.n[i]; cells += '<i class="l' + D.l[i] + '" title="' + (c || 'No') + ' contribution' + (c === 1 ? '' : 's') + ' on ' + fmt(day(i)) + '"></i>'; }
      gh.innerHTML = cells;
      let months = '', last = -1;
      for (let w = 0; w < weeks - 2; w++) { const dt = day(from + Math.max(0, w * 7 - pad)); if (dt.getMonth() !== last) { if (w || dt.getDate() < 15) months += '<span data-c="' + (w + 1) + '">' + M[dt.getMonth()] + '</span>'; last = dt.getMonth(); } }
      ghm.innerHTML = months;
      for (const sp of ghm.children) sp.style.gridColumn = sp.dataset.c + ' / span 3';
    };
    draw(); new ResizeObserver(draw).observe(wrap);
    gh.setAttribute('aria-label', D.total + ' GitHub contributions in the last year');
    document.getElementById('gh-total').textContent = D.total.toLocaleString('en-IN');
    document.getElementById('gh-asof').textContent = 'As of ' + fmt(day(D.n.length - 1)) + ', ' + day(D.n.length - 1).getFullYear();
  }).catch(() => { const sec = document.getElementById('activity'); if (sec && !signal.aborted) sec.hidden = true; });

  /* India clock with day/night mark (from suryaprakash.me) */
  {
    const clk = document.getElementById('clk'), sun = document.getElementById('sun');
    const F1 = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true });
    const F2 = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', hour: 'numeric', hour12: false });
    const tick = () => { const d = new Date(), h = +F2.format(d) % 24; clk.textContent = F1.format(d).toUpperCase(); sun.textContent = h >= 6 && h < 19 ? '\u2600\uFE0E' : '\u263E'; };
    tick(); setInterval(tick, 1000);
  }

  /* dot globe with India marked (ported from suryaprakash.me; land mask from Natural Earth) */
  {
    const cv = document.getElementById('globe'), c = cv.getContext('2d');
    const SZ = 168, dpr = Math.min(devicePixelRatio || 1, 2); cv.width = SZ * dpr; cv.height = SZ * dpr; c.scale(dpr, dpr);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var LM=["3d3ff0","1f0fffc","06e0ffff0","00080feffc","0000000f7f80","0000000000000","00001000000000","0000000000000000","00000000000000000","000002000000000000","00000100000000000000","000000400000000000000","0000003000000000000008","0000001c000000000000002","000000078000000000000602","00000003c0000000000041e00","00000001f800007000000f7e00","00000000fe00003c000003ffc00","000000007f00001f0000007ff00","000000003fc0000fc400003ffc00","000000001ff00007f1000001ff000","000000001ff80003fcc000003d800","000000003ffc0003ff2000001e800","000000003ffe0000ff800000000000","000000003fff0000ff800000c03800","000000007fff00007fc00001083800","000000003ffc0000ffc00002682400","000000003ff00000ffe00006700000","000000001fe00000fff00002300000","000000003f8000fffff00200000000","000000011e0001fffff00800000000","00000001000003ffffc0181e000000","0000001c000007fffee070f880000","000000ec20000ffffbe0f1d000000","000001c100001fffefc7ffe00000","0000078000001ffffe1fffe00000","0000078400003ffff7ffff80000","00000ff800007fbffffffe0000","00007ff80000f80fffffe0000","0000fff000012afdffffa400","0001fff0000f0feffffa200","0003ffe00039617ffff900","0007ffe0003f9bffffc00","000fffd000fffffffe00","001fffc01fffffffe00","007fef0061fffff840","08ff180007ffff80","1ffc42037ffffe8","1ffe988f7ffff8","7fffffc44000","32f9c107fe8","03e7003e0","04380300","04e020"];
    const PT = [];
    LM.forEach((h, r) => { const la = (-80 + r * 3) * Math.PI / 180, n = Math.max(6, Math.round(120 * Math.cos(la)));
      for (let k = 0; k < n; k++) { const lo = -180 + k * 360 / n, bit = (parseInt(h[k >> 2], 16) >> (3 - (k & 3))) & 1; PT.push([Math.cos(la), Math.sin(la), lo, !!bit]); } });
    let rot = -79, vel = 0, drag = null, vis = false, id = 0, last = 0;
    const R = 76, cx = 84, cy = 84, ct = Math.cos(.36), st = Math.sin(.36);
    /* resolved colours: a canvas can't read CSS variables */
    const ink = getComputedStyle(cv).color, chip = getComputedStyle(document.querySelector('.cfield')).backgroundColor;
    function draw(t) {
      c.clearRect(0, 0, SZ, SZ); c.globalAlpha = 1; c.fillStyle = chip; c.beginPath(); c.arc(cx, cy, R + 4, 0, 6.29); c.fill(); c.fillStyle = ink;
      for (const p of PT) { const lo = (p[2] + rot) * Math.PI / 180, x = p[0] * Math.sin(lo), y = p[1], z = p[0] * Math.cos(lo), y2 = y * ct - z * st, z2 = y * st + z * ct;
        if (z2 < 0) continue; c.globalAlpha = p[3] ? .35 + .6 * z2 : .12 * z2; const s = p[3] ? 2.2 : 1.2; c.fillRect(cx + x * R - s / 2, cy - y2 * R - s / 2, s, s); }
      const la = 20.6 * Math.PI / 180, lo = (79 + rot) * Math.PI / 180, x = Math.cos(la) * Math.sin(lo), y = Math.sin(la), z = Math.cos(la) * Math.cos(lo), y2 = y * ct - z * st, z2 = y * st + z * ct;
      if (z2 > 0) { const mx = cx + x * R, my = cy - y2 * R, pl = (t % 1.6) / 1.6;
        c.globalAlpha = (1 - pl) * .6; c.strokeStyle = '#e8505b'; c.lineWidth = 1.5; c.beginPath(); c.arc(mx, my, 2.5 + pl * 10, 0, 6.29); c.stroke();
        c.globalAlpha = 1; c.fillStyle = '#e8505b'; c.beginPath(); c.arc(mx, my, 2.8, 0, 6.29); c.fill(); }
      c.globalAlpha = 1;
    }
    function frame(now) { id = 0; if (!vis && !drag) return;
      if (drag || now - last >= 29) { const fs = last ? Math.min(4, (now - last) / 16.667) : 1; last = now;
        if (!drag) { if (Math.abs(vel) > .01) { rot += vel * fs; vel *= Math.pow(.95, fs); } else rot += .3 * fs; } draw(now / 1000); }
      id = requestAnimationFrame(frame); }
    const go = () => { if (!id && !reduce) { last = 0; id = requestAnimationFrame(frame); } };
    draw(0);
    new IntersectionObserver(e => { vis = e[e.length - 1].isIntersecting; if (vis) go(); }, { rootMargin: '100px' }).observe(cv);
    cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, r: rot, lx: e.clientX }; try { cv.setPointerCapture(e.pointerId); } catch (_) {} go(); });
    cv.addEventListener('pointermove', e => { if (!drag) return; rot = drag.r + (e.clientX - drag.x) * .9; vel = (e.clientX - drag.lx) * .9; drag.lx = e.clientX; if (reduce) draw(0); });
    const up = () => { drag = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  }
  }

  /* writing: the latest posts from MongoDB via /api/blogs (the static rows stay if this fails) */
  {
    const list = document.getElementById('posts');
    const when = (p) => { const d = new Date(p.date || p.createdAt || ''); return isNaN(d) ? (p.date || '') : d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }); };
    if (list) fetch('/api/blogs?limit=3', { signal }).then((r) => r.json()).then((j) => {
      const posts = (j && j.data) || [];
      if (!posts.length) return;
      list.replaceChildren(...posts.map((p) => {
        const a = document.createElement('a'); a.className = 'r'; a.href = '/blogs/' + encodeURIComponent(p.slug);
        const h = document.createElement('h3'); h.textContent = p.title;
        const y = document.createElement('span'); y.className = 'yr'; y.textContent = [when(p), p.readTime].filter(Boolean).join(' · ');
        a.append(h, y); return a;
      }));
    }).catch(() => {});
  }

  /* visitor count from MongoDB via /api/visitors (counted once per browser session) */
  {
    const el = document.getElementById('vcount'), wrap = document.getElementById('vwrap');
    let mode = 'hit';
    try { if (sessionStorage.getItem('has_visited_portfolio_session')) mode = 'get'; else sessionStorage.setItem('has_visited_portfolio_session', 'true'); } catch (_) {}
    const ord = (n) => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
    if (el) fetch('/api/visitors?mode=' + mode + '&t=' + Date.now(), mode === 'hit' ? { cache: 'no-store' } : { cache: 'no-store', signal })
      .then((r) => r.json()).then((d) => { if (signal.aborted || !d || typeof d.value !== 'number') return; el.textContent = ord(d.value); wrap.hidden = false; }).catch(() => {});
  }

  return () => { ac.abort(); stops.forEach((f) => f()); frames.forEach((id) => window.cancelAnimationFrame(id)); frames.clear() }
}
