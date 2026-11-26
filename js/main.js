/* KaBhumM!!! — Water as Mirror · Virtual Experience */
(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const body = document.body;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);

  /* ------------------------------------------------------------------
     01 · IMAGE SEQUENCE (scroll-scrubbed intro film)
  ------------------------------------------------------------------ */
  const FRAMES = 475;
  const src = i => `assets/seq/f_${String(i + 1).padStart(4, '0')}.webp`;
  const canvas = $('#seq');
  const ctx = canvas.getContext('2d');
  const frames = new Array(FRAMES);
  let loadedCount = 0, current = 0, drawn = -1;
  const ring = $('#ring');

  function loadFrame(i) {
    if (frames[i]) return;
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => {
      im.ok = true; loadedCount++;
      if (ring) ring.style.strokeDashoffset = 352 * (1 - Math.min(1, loadedCount / FRAMES));
      if (Math.abs(i - current) < 6) drawn = -1, render();
    };
    im.src = src(i);
    frames[i] = im;
  }
  // Progressive loading: coarse pass first so scrubbing works quickly, then fill in.
  const order = [];
  for (const step of [16, 8, 4, 2, 1]) for (let i = 0; i < FRAMES; i += step) if (!order.includes(i)) order.push(i);
  let qi = 0;
  function pump() {
    let n = 0;
    while (qi < order.length && n < 6) { loadFrame(order[qi++]); n++; }
    if (qi < order.length) setTimeout(pump, 40);
  }
  pump();

  function nearestLoaded(i) {
    for (let d = 0; d < FRAMES; d++) {
      if (frames[i - d] && frames[i - d].ok) return frames[i - d];
      if (frames[i + d] && frames[i + d].ok) return frames[i + d];
    }
    return null;
  }
  function sizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
    drawn = -1; render();
  }
  function render() {
    if (drawn === current) return;
    const im = nearestLoaded(current);
    if (!im) return;
    const cw = canvas.width, ch = canvas.height;
    const s = Math.max(cw / im.naturalWidth, ch / im.naturalHeight);
    const w = im.naturalWidth * s, h = im.naturalHeight * s;
    ctx.drawImage(im, (cw - w) / 2, (ch - h) / 2, w, h);
    if (im === frames[current]) drawn = current;
  }
  addEventListener('resize', sizeCanvas);
  sizeCanvas();

  /* ------------------------------------------------------------------
     ENTER
  ------------------------------------------------------------------ */
  const video = $('#loop');
  let entered = false;
  function enter() {
    if (entered) return;
    entered = true;
    window.scrollTo(0, 0);
    body.classList.add('entered');
    body.classList.remove('locked');
    setTimeout(() => video.pause(), 1400);
    measure(); onScroll();
  }
  $('#enterBtn').addEventListener('click', enter);
  addEventListener('keydown', e => { if (!entered && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); enter(); } });
  // A first wheel / swipe on the landing also opens the portal
  addEventListener('wheel', e => { if (!entered && e.deltaY > 30) enter(); }, { passive: true });

  /* ------------------------------------------------------------------
     LAYOUT MEASUREMENT
  ------------------------------------------------------------------ */
  const mirror = $('#mirror');
  const captions = $$('#captions p').map(p => ({ el: p, from: +p.dataset.from, to: +p.dataset.to }));
  const seqBar = $('#seqBar');
  const cue = $('.scroll-cue');
  const hsecs = $$('.hscroll').map(sec => {
    const n = +sec.dataset.panels;
    sec.style.setProperty('--panels', n);
    return { sec, n, track: $('.h-track', sec), bar: $('.h-progress i', sec), tabs: $$('.subnav button', sec), panels: $$('.panel', sec), active: -1 };
  });
  const parallax = $$('[data-speed]').map(el => ({ el, speed: +el.dataset.speed }));
  const sections = $$('[data-section]');
  const dots = $$('#dots a');
  let vh = innerHeight;
  function measure() { vh = innerHeight; }
  addEventListener('resize', () => { measure(); onScroll(); });

  const top = el => el.getBoundingClientRect().top + scrollY;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* ------------------------------------------------------------------
     SCROLL LOOP
  ------------------------------------------------------------------ */
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }
  addEventListener('scroll', onScroll, { passive: true });

  function update() {
    ticking = false;
    const y = scrollY;

    // 01 · sequence — set the target only; the smoothing loop below eases toward it
    if (entered) {
      seqTarget = clamp(y / (mirror.offsetHeight - vh));
      startSmooth();
    }

    // horizontal sections
    for (const h of hsecs) {
      const t = top(h.sec), span = h.sec.offsetHeight - vh;
      const p = clamp((y - t) / span);
      h.track.style.transform = `translate3d(${-p * (h.n - 1) * 100}vw,0,0)`;
      h.bar.style.width = (p * 100) + '%';
      const idx = Math.round(p * (h.n - 1));
      if (idx !== h.active) {
        h.active = idx;
        h.tabs.forEach((b, i) => b.classList.toggle('on', i === idx));
        h.sec.dispatchEvent(new CustomEvent('panel', { detail: idx }));
      }
      // inner parallax on panel backgrounds
      h.panels.forEach((pn, i) => {
        const bg = $('.bg', pn);
        if (bg) bg.style.transform = `translate3d(${(p * (h.n - 1) - i) * 18}vw,0,0)`;
      });
    }

    body.classList.toggle('past-intro', y > mirror.offsetHeight - vh * 0.6);

    // vertical parallax
    if (!reduce) for (const o of parallax) {
      const r = o.el.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 2) continue;
      const d = (r.top + r.height / 2) - vh / 2;
      o.el.style.transform = `translate3d(0,${d * -o.speed}px,0)`;
    }

    // active section dot
    let active = 0;
    sections.forEach((s, i) => { if (top(s) <= y + vh * 0.5) active = i; });
    dots.forEach((d, i) => d.classList.toggle('on', i === active));
  }

  /* ------------------------------------------------------------------
     SEQUENCE SMOOTHING (inertia, like scrollsequence.com)
     The scroll sets a target; the displayed frame glides toward it and
     settles gently after the user stops scrolling.
  ------------------------------------------------------------------ */
  const SMOOTH = 0.07;            // lower = longer, softer glide (0.04–0.15)
  let seqTarget = 0, seqPos = 0, smoothing = false, lastT = 0;
  function startSmooth() {
    if (smoothing) return;
    smoothing = true; lastT = performance.now();
    requestAnimationFrame(smoothStep);
  }
  function smoothStep(t) {
    const dt = Math.min(64, t - lastT); lastT = t;
    const k = reduce ? 1 : 1 - Math.pow(1 - SMOOTH, dt / 16.67);   // frame-rate independent
    seqPos += (seqTarget - seqPos) * k;
    if (Math.abs(seqTarget - seqPos) < 0.00005) seqPos = seqTarget;
    paintSequence(seqPos);
    if (seqPos !== seqTarget) requestAnimationFrame(smoothStep);
    else smoothing = false;
  }
  function paintSequence(p) {
    const f = Math.round(p * (FRAMES - 1));
    if (f !== current) { current = f; render(); }
    seqBar.style.width = (p * 100) + '%';
    cue.style.opacity = p > 0.03 ? 0 : 1;
    for (const c of captions) {
      const mid = (c.from + c.to) / 2, half = (c.to - c.from) / 2;
      const o = clamp(1 - Math.abs(p - mid) / half) * 1.6;
      c.el.style.opacity = clamp(o);
      c.el.style.transform = `translateY(${(p - mid) * -260}px)`;
    }
  }

  /* ------------------------------------------------------------------
     NAVIGATION (sitemap, dots, sub-tabs)
  ------------------------------------------------------------------ */
  const sitemap = $('#sitemap'), menuBtn = $('#menuBtn');
  function toggleMenu(open) {
    open = open ?? !sitemap.classList.contains('open');
    sitemap.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', open);
    sitemap.setAttribute('aria-hidden', !open);
  }
  menuBtn.addEventListener('click', () => toggleMenu());
  addEventListener('keydown', e => { if (e.key === 'Escape') { toggleMenu(false); closeModal(); } });

  function goto(id, panel = 0) {
    if (!entered) enter();
    const sec = document.getElementById(id);
    if (!sec) return;
    let y = top(sec);
    if (id === 'mirror') y = 0;
    const h = hsecs.find(x => x.sec === sec);
    if (h && panel) y += (panel / (h.n - 1)) * (sec.offsetHeight - vh) + 2;
    window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-goto]');
    if (!a) return;
    e.preventDefault();
    toggleMenu(false);
    goto(a.dataset.goto, +(a.dataset.panel || 0));
  });
  hsecs.forEach(h => h.tabs.forEach((b, i) => b.addEventListener('click', () => goto(h.sec.id, i))));

  /* ------------------------------------------------------------------
     REVEALS + COUNTERS
  ------------------------------------------------------------------ */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    $$('[data-count]', e.target).forEach(countUp);
    io.unobserve(e.target);
  }), { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach(el => io.observe(el));

  function countUp(el) {
    const end = +el.dataset.count, t0 = performance.now(), dur = 1800;
    (function step(t) {
      const k = clamp((t - t0) / dur), v = Math.round(end * (1 - Math.pow(1 - k, 3)));
      el.textContent = v.toLocaleString('en-IN') + (k === 1 ? '+' : '');
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* ------------------------------------------------------------------
     04 · ARTWORK MODAL
  ------------------------------------------------------------------ */
  const rooms = [
    { cat: 'Installation', title: 'The house the water entered', img: 'flooded-house', artist: 'Radha Gomaty', work: 'Water as Mirror', size: 'Site-specific installation', text: 'A tidal-flood-affected home rebuilt inside the museum courtyard — the threshold of the exhibition, and of this virtual experience.' },
    { cat: 'Visual Art', title: 'Visual narratives of the coast', img: 'mural-screen', artist: 'Artist name', work: 'Artwork title', size: 'Dimensions', text: 'Artists working across mediums to create visual narratives about coastal ecosystems.' },
    { cat: 'Movement / Performance', title: 'Bodies that remember water', img: 'performance', artist: 'Performer name', work: 'Performance title', size: 'Duration', text: 'Performers drawing on classical, folk and contemporary traditions — music, dance, theatre and spoken word — to tell stories of coastal life.' },
    { cat: 'Poetry / Sound', title: 'Voices from the estuary', img: 'gallery-red', artist: 'Poet / sound artist', work: 'Work title', size: 'Duration', text: 'Poems and soundscapes recorded with the communities of Paravur, Vypin and Puthenvelikkara.' },
    { cat: 'Film / Documentary', title: 'Moving images of a slow disaster', img: 'film-installation', artist: 'Filmmaker', work: 'Film title', size: 'Duration', text: 'Films and documentary works that sit inside the exhibition as encounters rather than screenings.' },
    { cat: 'Participatory / Mixed Media', title: 'Made together', img: 'cycle-installation', artist: 'Artist / collective', work: 'Work title', size: 'Dimensions', text: 'Works made with and by the community — upcycled, assembled and carried through flooded lanes.' }
  ];
  const modal = $('#modal');
  function openModal(d) {
    $('#mImg').src = `assets/img/${d.img}.webp`; $('#mImg').alt = d.title;
    $('#mCat').textContent = d.cat; $('#mTitle').textContent = d.title;
    $('#mArtist').textContent = d.artist; $('#mWork').textContent = d.work; $('#mSize').textContent = d.size;
    $('#mText').textContent = d.text;
    modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false');
  }
  function closeModal() { modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); }
  $$('.room').forEach(b => b.addEventListener('click', () => openModal(rooms[+b.dataset.room])));
  $('#modalClose').addEventListener('click', closeModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
  const catalogue = { cat: 'The KaBhumM!!! Catalogue', title: 'Aazhi / Azhi / Azhal', img: 'sketch-wall', artist: 'KaBhumM!!! — curated by Radha Gomaty', work: 'Ocean / Estuary / Grief', size: 'Flipbook (PDF / page images)', text: 'A separate archival object — not the main website narrative. The flipbook will open here.' };
  $$('#catalogueBtn, .cat-link').forEach(a => a.addEventListener('click', e => { e.preventDefault(); openModal(catalogue); }));

  /* ------------------------------------------------------------------
     5.1 · TIDAL CALENDAR (illustrative data)
  ------------------------------------------------------------------ */
  const months = [{ y: 2025, m: 9 }, { y: 2025, m: 10 }, { y: 2025, m: 11 }]; // Oct–Dec
  const monthName = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const notes = [
    'Water came in through the kitchen before dawn. Moved the rice sacks to the loft.',
    'Road to the school under water. Children stayed home.',
    'Salt water around the well again. Coconut saplings yellowing.',
    'Tide entered the courtyard at 6:40 pm, receded by midnight.',
    'Could not take the canoe out — the water stayed too high to pass the bridge.',
    'Grandmother could not reach the clinic. Water up to the knee on the lane.',
    'Floor tiles lifting in the front room. Third time this month.',
    'Water inside the house. We slept at the neighbour’s upstairs.'
  ];
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const calData = months.map(({ y, m }) => {
    const days = new Date(y, m + 1, 0).getDate(), out = {};
    for (let d = 1; d <= days; d++) {
      const phase = Math.cos(((d + m * 30.4) / 14.77) * Math.PI * 2); // spring/neap rhythm
      let lvl = phase > 0.55 ? (rnd() > 0.25 ? 1 + Math.round(rnd() * 2 * phase) : 0) : (rnd() > 0.88 ? 1 : 0);
      if (lvl) out[d] = { l: Math.min(3, lvl), cm: 18 + lvl * 17 + Math.round(rnd() * 12), t: `${5 + Math.floor(rnd() * 3)}:${String(Math.floor(rnd() * 6) * 10).padStart(2, '0')}`, note: notes[Math.floor(rnd() * notes.length)] };
    }
    return out;
  });
  let mi = 0;
  const grid = $('#calGrid'), obs = $('#obs');
  function drawCal() {
    const { y, m } = months[mi], data = calData[mi];
    $('#calTitle').textContent = `${monthName[m]} ${y}`;
    const first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
    let html = '';
    for (let i = 0; i < first; i++) html += '<button class="empty" tabindex="-1"></button>';
    for (let d = 1; d <= days; d++) {
      const e = data[d];
      html += e ? `<button class="has" data-d="${d}" data-l="${e.l}" style="--lvl:${[0, 28, 58, 100][e.l]}%">${d}<span class="pen">${e.cm}</span></button>` : `<button tabindex="-1">${d}</button>`;
    }
    grid.innerHTML = html;
    obs.innerHTML = '<p class="obs-empty">Select a marked date</p>';
  }
  grid.addEventListener('click', e => {
    const b = e.target.closest('.has'); if (!b) return;
    $$('.sel', grid).forEach(x => x.classList.remove('sel')); b.classList.add('sel');
    const { y, m } = months[mi], d = +b.dataset.d, en = calData[mi][d];
    const lv = ['Dry', 'Ankle-deep', 'Knee-deep', 'Inside the home'][en.l];
    obs.innerHTML = `<h5>${d} ${monthName[m]} ${y}</h5><p class="meta">${lv} · ~${en.cm} cm · recorded ${en.t} pm</p><q>${en.note}</q>`;
  });
  $('#calPrev').addEventListener('click', () => { mi = (mi + months.length - 1) % months.length; drawCal(); });
  $('#calNext').addEventListener('click', () => { mi = (mi + 1) % months.length; drawCal(); });
  drawCal();

  /* ------------------------------------------------------------------
     5.2 · FLOOD MAP LAYERS
  ------------------------------------------------------------------ */
  const layers = $$('#floodMap .layer');
  function syncLayers() {
    const on = $$('#toggles button.on').map(b => b.dataset.layer);
    layers.forEach(l => l.classList.toggle('on', on.includes(l.dataset.layer)));
  }
  $$('#toggles button').forEach(b => b.addEventListener('click', () => { b.classList.toggle('on'); syncLayers(); }));
  syncLayers();

  /* ------------------------------------------------------------------
     5.3 · SEASIGHT DASHBOARD (sample data)
  ------------------------------------------------------------------ */
  const chart = $('#seaChart');
  const W = 560, H = 220, N = 60;
  const tide = Array.from({ length: N }, (_, i) => 70 + 35 * Math.sin(i / 3.1) * (0.65 + 0.35 * Math.cos(i / 9.5)) + (Math.sin(i * 1.7) * 5));
  const reports = tide.map(v => Math.max(0, Math.round((v - 88) / 3 + Math.sin(v) * 1.5)));
  const xs = i => (i / (N - 1)) * W, ys = v => H - 20 - ((v - 20) / 110) * (H - 40);
  const linePath = tide.map((v, i) => `${i ? 'L' : 'M'}${xs(i).toFixed(1)},${ys(v).toFixed(1)}`).join('');
  const thresh = ys(95);
  chart.innerHTML = `
    <line x1="0" x2="${W}" y1="${thresh}" y2="${thresh}" stroke="#d06b43" stroke-dasharray="4 5" stroke-width="1" opacity=".7"/>
    <text x="${W - 4}" y="${thresh - 6}" text-anchor="end" fill="#d06b43" font-size="10" font-family="Manrope">flooding threshold</text>
    ${reports.map((r, i) => r ? `<rect class="bar" x="${xs(i) - 3}" y="${H - 20 - r * 9}" width="6" height="${r * 9}" fill="#ece2cf" opacity=".55" style="transform-origin:${xs(i)}px ${H - 20}px"/>` : '').join('')}
    <path id="tideLine" d="${linePath}" fill="none" stroke="#7fc8c0" stroke-width="2.2"/>
    <line x1="0" x2="${W}" y1="${H - 20}" y2="${H - 20}" stroke="rgba(236,226,207,.2)"/>
    <text x="0" y="${H - 4}" fill="#b9ab92" font-size="10" font-family="Manrope">tide gauge (line) · community reports (bars) · last 60 tides</text>`;
  const tl = $('#tideLine'), len = tl.getTotalLength();
  tl.style.strokeDasharray = len; tl.style.strokeDashoffset = len;
  const bars = $$('.bar', chart);
  bars.forEach(b => { b.style.transform = 'scaleY(0)'; b.style.transition = 'transform .6s'; });
  let seaPlayed = false, stepTimer;
  function playSea() {
    if (!seaPlayed) {
      seaPlayed = true;
      tl.style.transition = 'stroke-dashoffset 2.4s ease'; tl.style.strokeDashoffset = 0;
      bars.forEach((b, i) => setTimeout(() => b.style.transform = 'scaleY(1)', 400 + i * 30));
      tick($('#kPeak'), Math.round(Math.max(...tide))); tick($('#kObs'), 1284); tick($('#kHomes'), 312);
    }
    const li = $$('#steps li'); let k = 0;
    clearInterval(stepTimer);
    const adv = () => { li.forEach((l, i) => l.classList.toggle('on', i <= k)); k = (k + 1) % (li.length + 1); };
    adv(); stepTimer = setInterval(adv, 1100);
  }
  function tick(el, end) {
    const t0 = performance.now();
    (function s(t) { const k = clamp((t - t0) / 1600); el.textContent = Math.round(end * k).toLocaleString('en-IN'); if (k < 1) requestAnimationFrame(s); })(t0);
  }
  $('#evidence').addEventListener('panel', e => { if (e.detail === 3) playSea(); else clearInterval(stepTimer); });

  /* ------------------------------------------------------------------
     06 · SANDBOX — gentle mouse parallax on the projection
  ------------------------------------------------------------------ */
  const sandImg = $('.sand-img img');
  if (!reduce && matchMedia('(pointer:fine)').matches) {
    $('#sandbox').addEventListener('mousemove', e => {
      const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
      sandImg.style.transform = `scale(1.06) translate(${x * -16}px,${y * -12}px)`;
    });
  }

  update();
})();
