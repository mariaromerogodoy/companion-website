/* =========================================================
   Companion: case study
   A tiny scroll engine: every [data-scene] element receives
   its scroll progress as the CSS variable --p (0 → 1).
   CSS does the drawing; JS only measures.
   ========================================================= */
(() => {
  'use strict';

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  /* ---------- 1. Word-by-word statement ---------- */
  $$('[data-split]').forEach((el) => {
    const highlights = (el.dataset.highlight || '').split(',').filter(Boolean);
    const text = el.textContent.trim();
    const words = text.split(/\s+/);
    el.textContent = '';
    const sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = text;
    el.append(sr);
    words.forEach((w, i) => {
      const span = document.createElement('span');
      span.className = 'w';
      span.setAttribute('aria-hidden', 'true');
      span.style.setProperty('--i', i);
      if (highlights.some((h) => w.toLowerCase().startsWith(h))) span.classList.add('hl');
      span.textContent = w;
      el.append(span, ' ');
    });
    el.style.setProperty('--n', words.length);
  });

  /* ---------- 2. Reveal on enter ---------- */
  const revealIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('is-in');
        revealIO.unobserve(e.target);
      }
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
  $$('[data-reveal]').forEach((el) => revealIO.observe(el));

  /* ---------- 3. Competitive audit (positions measured from the research deck) ---------- */
  const AUDIT = {
    maps: ['color', 'logo', 'type', 'imagery'],
    labels: {
      color:   { top: 'Light',      bottom: 'Dark',    left: 'Saturated',    right: 'Muted' },
      logo:    { top: 'Emerging',   bottom: 'Residual', left: 'Pictorial',   right: 'Watermark' },
      type:    { top: 'Sans serif', bottom: 'Serif',   left: 'Bold',         right: 'Thin' },
      imagery: { top: 'Casual',     bottom: 'Serious', left: 'Illustration', right: 'Lifestyle photos' },
    },
    zone: { color: [-0.451, 0.14], logo: [-0.157, -0.611], type: [-0.005, -0.533], imagery: [0.652, -0.584] },
    logos: [
      ['cvs', 'CVS Health',              { color: [-0.76, -0.722],  type: [0.0, -0.014],   imagery: [0.79, -0.178],  logo: [0.227, 0.256] }],
      ['walgreens', 'Walgreens',         { color: [-0.498, -0.206], type: [0.207, 0.129],  imagery: [1.049, -0.352], logo: [-1.015, -0.359] }],
      ['unitedhealth', 'UnitedHealth Group', { color: [0.528, 0.66], type: [0.936, 0.491], imagery: [0.176, -0.145], logo: [-0.352, 0.194] }],
      ['kaiser', 'Kaiser Permanente',    { color: [0.198, -0.131],  type: [0.312, -0.511], imagery: [0.558, -0.145], logo: [-0.75, -0.163] }],
      ['zocdoc', 'Zocdoc',               { color: [-0.387, -0.8],   type: [-0.09, -0.603], imagery: [-0.84, -0.479], logo: [-0.575, -0.845] }],
      ['elevance', 'Elevance Health',    { color: [-0.452, 0.523],  type: [-0.491, -0.644], imagery: [0.137, -0.351], logo: [-0.283, -0.724] }],
      ['cigna', 'The Cigna Group',       { color: [-0.413, -0.008], type: [-0.245, -0.818], imagery: [0.509, 0.285], logo: [-0.413, -0.479] }],
      ['jnj', 'Johnson & Johnson',       { color: [-0.19, -0.584],  type: [0.312, -0.145], imagery: [0.396, -0.296], logo: [0.645, -0.356] }],
      ['abbvie', 'AbbVie',               { color: [0.211, 0.66],    type: [0.891, -0.452], imagery: [0.173, 0.285],  logo: [0.807, 0.162] }],
      ['springhealth', 'Spring Health',  { color: [-0.53, 0.66],    type: [0.76, -0.137],  imagery: [0.567, -0.681], logo: [0.328, -0.099] }],
      ['blueshield', 'Blue Shield of California', { color: [-0.19, 0.418], type: [0.564, -0.356], imagery: [0.901, -0.617], logo: [-0.751, -0.39] }],
      ['headway', 'Headway',             { color: [-0.905, -0.443], type: [-0.3, -0.479],  imagery: [0.677, -0.447], logo: [-0.827, 0.283] }],
      ['mckesson', 'McKesson',           { color: [0.26, 0.299],    type: [-0.562, -0.42], imagery: [0.334, 0.537],  logo: [0.422, -0.479] }],
      ['lilly', 'Lilly',                 { color: [-0.751, -0.206], type: [-0.022, -0.388], imagery: [0.286, -0.781], logo: [0.218, -0.232] }],
      ['noom', 'Noom',                   { color: [-0.174, -0.269], type: [0.208, -0.644], imagery: [0.228, -0.603], logo: [0.719, -0.131] }],
    ],
  };

  const map = $('#map');
  const zone = $('#zone');
  const chips = [];
  let auditIndex = -1;
  if (map) {
    // axis labels: one span per map in each slot, cross-faded
    ['top', 'bottom', 'left', 'right'].forEach((slot) => {
      const holder = $(`.ml-${slot}`, map);
      AUDIT.maps.forEach((m) => {
        const s = document.createElement('span');
        s.dataset.map = m;
        s.textContent = AUDIT.labels[m][slot];
        holder.append(s);
      });
    });
    AUDIT.logos.forEach(([file, name, pos], i) => {
      const chip = document.createElement('div');
      chip.className = 'chip';
      chip.style.setProperty('--d', `${i * 28}ms`);
      const img = document.createElement('img');
      img.src = `assets/img/logos/${file}.webp`;
      img.alt = name;
      img.loading = 'lazy';
      img.decoding = 'async';
      chip.append(img);
      map.append(chip);
      chips.push([chip, pos]);
    });
  }
  const placeAt = (el, [x, y]) => {
    el.style.left = `${50 + clamp(x, -0.96, 0.96) * 50}%`;
    el.style.top = `${50 + clamp(y, -0.94, 0.94) * 50}%`;
  };
  function setAudit(i) {
    if (i === auditIndex || !map) return;
    auditIndex = i;
    const m = AUDIT.maps[i];
    chips.forEach(([chip, pos]) => placeAt(chip, pos[m]));
    placeAt(zone, AUDIT.zone[m]);
    $$('.map-label span', map).forEach((s) => s.classList.toggle('on', s.dataset.map === m));
    $$('.audit-tabs button').forEach((t, k) => t.setAttribute('aria-pressed', String(k === i)));
  }
  setAudit(0);

  /* ---------- 4. Scenes ---------- */
  const scenes = $$('[data-scene]').map((el) => ({
    el,
    name: el.dataset.scene,
    p: -1,
    ats: $$('[data-at]', el),
  }));
  const byName = (n) => scenes.find((s) => s.name === n);

  // journey line: draw by x-position, not by path length, so points pop exactly when reached
  const jLine = $('#journeyLine');
  const jClip = $('#areaClipRect');
  const jPts = $$('.journey .pt');
  const jCols = $$('.journey-cols > div');
  const J = [[100, 180], [300, 168], [500, 204], [700, 100], [900, 130], [1000, 100]];
  const jSeg = J.slice(1).map((pt, i) => Math.hypot(pt[0] - J[i][0], pt[1] - J[i][1]));
  const jLen = jSeg.reduce((a, b) => a + b, 0);
  const lenAtX = (x) => {
    let acc = 0;
    for (let i = 0; i < jSeg.length; i++) {
      const [x0] = J[i];
      const [x1] = J[i + 1];
      if (x <= x1) return acc + jSeg[i] * clamp((x - x0) / (x1 - x0));
      acc += jSeg[i];
    }
    return jLen;
  };
  if (jLine) {
    jLine.style.strokeDasharray = `${jLen} ${jLen}`;
    jLine.style.strokeDashoffset = jLen;
  }

  const features = $('.features');
  const film = byName('film');
  const track = $('#track');
  let filmDist = 0;
  const nav = $('#nav');

  const handlers = {
    journey(p) {
      const q = clamp((p - 0.08) / 0.7);
      const x = 100 + q * 900;
      jLine.style.strokeDashoffset = jLen - lenAtX(x);
      jClip.setAttribute('width', x);
      let current = 0;
      jPts.forEach((pt, i) => {
        const on = q >= Number(pt.dataset.x) - 0.002 && q > 0;
        pt.classList.toggle('on', on);
        jCols[i].classList.toggle('on', on);
        if (on) current = i;
      });
      jCols.forEach((c, i) => c.classList.toggle('current', i === current));
    },
    audit(p) {
      setAudit(Math.min(3, Math.floor(p * 4)));
    },
    process(p, s) {
      const phase = p < 0.34 ? 0 : p < 0.67 ? 1 : 2;
      if (s.el.dataset.phase !== String(phase)) {
        s.el.dataset.phase = phase;
        $$('.stepper button', s.el).forEach((t, k) => t.setAttribute('aria-pressed', String(k === phase)));
      }
    },
    film(p) {
      track.style.setProperty('--tx', `${(-p * filmDist).toFixed(1)}px`);
    },
  };

  function sizeFilm() {
    if (!film || !track) return;
    const last = track.lastElementChild;
    const padR = parseFloat(getComputedStyle(track).paddingRight) || 0;
    filmDist = Math.max(0, last.offsetLeft + last.offsetWidth + padR - window.innerWidth);
    film.el.style.height = `${filmDist + window.innerHeight}px`;
  }

  let ticking = false;
  function frame() {
    ticking = false;
    const vh = window.innerHeight;
    for (const s of scenes) {
      const r = s.el.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 2) continue;
      const total = r.height - vh;
      // sticky scenes: 0 when the top reaches the top, 1 when the bottom reaches the bottom.
      // in-flow elements (shorter than the viewport): 0 entering from below, 1 leaving at the top.
      const p = total > 1 ? clamp(-r.top / total) : clamp((vh - r.top) / (vh + r.height));
      if (Math.abs(p - s.p) < 0.0002) continue;
      s.p = p;
      s.el.style.setProperty('--p', p.toFixed(4));
      for (const a of s.ats) {
        const until = a.dataset.until;
        a.classList.toggle('on', p >= Number(a.dataset.at) && (until === undefined || p < Number(until)));
      }
      if (handlers[s.name]) handlers[s.name](p, s);
    }

    // nav: scroll progress, active section, dark mode over purple
    const max = document.documentElement.scrollHeight - vh;
    nav.style.setProperty('--sp', clamp(window.scrollY / max).toFixed(4));
    let active = null;
    for (const [id, link] of navLinks) {
      const el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top <= vh * 0.45) active = link;
    }
    navLinks.forEach(([, link]) => link.classList.toggle('is-active', link === active));
    nav.classList.toggle('is-dark', overPurple());
  }

  const navLinks = $$('.nav-links a').map((a) => [a.getAttribute('href').slice(1), a]);
  const purple = byName('purple');
  const closing = byName('closing');
  function overPurple() {
    const h = nav.offsetHeight;
    if (purple) {
      const r = purple.el.getBoundingClientRect();
      if (r.top <= 0 && r.bottom > h && purple.p > 0.24) return true;
    }
    if (closing) {
      const r = closing.el.getBoundingClientRect();
      if (r.top <= h && r.bottom > h) return true;
    }
    return false;
  }

  const request = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(frame);
    }
  };
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', () => {
    sizeFilm();
    scenes.forEach((s) => { s.p = -1; });
    request();
  });
  window.addEventListener('load', () => { sizeFilm(); request(); });
  sizeFilm();
  frame();

  /* ---------- 5. Features: sticky visual follows the step in view ---------- */
  if (features) {
    const steps = $$('.step', features);
    steps[0].classList.add('is-current');
    const stepIO = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        features.dataset.active = e.target.dataset.step;
        steps.forEach((st) => st.classList.toggle('is-current', st === e.target));
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach((st) => stepIO.observe(st));
  }

  /* ---------- 6. Tabs that scrub their scene ---------- */
  function scrubTo(sceneName, i, count) {
    const s = byName(sceneName);
    if (!s) return;
    const top = s.el.getBoundingClientRect().top + window.scrollY;
    const total = s.el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + total * ((i + 0.5) / count), behavior: 'smooth' });
  }
  $$('.audit-tabs button').forEach((t) => t.addEventListener('click', () => scrubTo('audit', Number(t.dataset.i), 4)));
  $$('.stepper button').forEach((t) => t.addEventListener('click', () => scrubTo('process', Number(t.dataset.i), 3)));

  /* ---------- 7. Only play the video while it is on screen ---------- */
  $$('video[autoplay]').forEach((v) => {
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) v.play().catch(() => {});
      else v.pause();
    }).observe(v);
  });

  /* ---------- 8. The film: plays with sound when you press "Watch the film" ---------- */
  const reel = $('#reel');
  if (reel) {
    const movie = $('video', reel);
    const play = $('.reel-play', reel);
    const label = $('.reel-label', reel);
    play.addEventListener('click', () => {
      reel.classList.add('is-playing');
      movie.muted = false;
      movie.controls = true;
      movie.play().catch(() => {
        reel.classList.remove('is-playing');
        movie.controls = false;
      });
    });
    movie.addEventListener('ended', () => {
      reel.classList.remove('is-playing');
      movie.controls = false;
      label.textContent = 'Watch again';
      movie.load(); // back to the poster
    });
    // pause if you scroll away mid-film; the controls stay so you can resume
    new IntersectionObserver(([e]) => {
      if (!e.isIntersecting && !movie.paused) movie.pause();
    }, { threshold: 0.2 }).observe(reel);
  }
})();
