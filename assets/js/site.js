/*
 * BetOut — interactivité du site. Aucune dépendance, aucun appel réseau, aucun stockage.
 * Respecte « Réduire les animations » (prefers-reduced-motion).
 */
(() => {
  'use strict';

  document.documentElement.classList.add('js');

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const isReduced = () => reducedMotion.matches;
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const euro = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });

  /* ---------------------------------------------------------------------------------------------
   * En-tête : ombre au défilement, menu mobile
   * ------------------------------------------------------------------------------------------- */
  const header = document.querySelector('.site-header');
  if (header) {
    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  const toggle = document.querySelector('.menu-toggle');
  const nav = document.getElementById('site-nav');
  if (toggle && nav) {
    const setOpen = (open) => {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    };
    toggle.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
    nav.addEventListener('click', (event) => {
      if (event.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        setOpen(false);
        toggle.focus();
      }
    });
    document.addEventListener('click', (event) => {
      if (!nav.contains(event.target) && !toggle.contains(event.target)) setOpen(false);
    });
  }

  /* ---------------------------------------------------------------------------------------------
   * Ciel étoilé : étoiles placées par un tracé calculé (pas de hasard, DESIGN.md principe 4)
   * ------------------------------------------------------------------------------------------- */
  // Toutes les cartes indigo reçoivent le ciel étoilé des encarts de l'app (StarryBackground).
  document.querySelectorAll('.card--primary, .mini-card--primary, .view--sos').forEach((card) => {
    if (card.querySelector(':scope > .stars')) return;
    const layer = document.createElement('div');
    layer.className = 'stars';
    layer.setAttribute('aria-hidden', 'true');
    const area = card.offsetWidth * card.offsetHeight;
    layer.dataset.stars = String(area ? Math.max(6, Math.min(30, Math.round(area / 6000))) : 24);
    card.prepend(layer);
  });

  document.querySelectorAll('.stars').forEach((layer) => {
    const count = Number(layer.dataset.stars || 28);
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < count; i += 1) {
      const star = document.createElement('i');
      // Suite de Weyl (nombre d'or) : répartition régulière, identique à chaque visite.
      const x = ((i * 0.618034 + 0.13) % 1) * 100;
      const y = ((i * 0.381966 + 0.07) % 1) * 100;
      const size = 2 + (i % 3);
      star.style.left = `${x.toFixed(2)}%`;
      star.style.top = `${y.toFixed(2)}%`;
      star.style.setProperty('--s', `${size}px`);
      star.style.setProperty('--d', `${-((i * 0.37) % 4).toFixed(2)}s`);
      fragment.appendChild(star);
    }
    layer.appendChild(fragment);
  });

  /* ---------------------------------------------------------------------------------------------
   * Compteurs qui grimpent
   * ------------------------------------------------------------------------------------------- */
  const easeStandard = (t) => {
    // Approximation de cubic-bezier(0.2, 0.8, 0.2, 1).
    return 1 - Math.pow(1 - t, 3.2);
  };

  function animateNumber(el, to, { duration = 1200, format = (n) => euro.format(n) } = {}) {
    const from = Number(el.dataset.current || 0);
    el.dataset.current = String(to);
    if (isReduced() || from === to) {
      el.textContent = format(to);
      return;
    }
    const start = performance.now();
    cancelAnimationFrame(Number(el.dataset.raf || 0));
    const frame = (now) => {
      const t = Math.min(1, (now - start) / duration);
      el.textContent = format(Math.round(from + (to - from) * easeStandard(t)));
      if (t < 1) el.dataset.raf = String(requestAnimationFrame(frame));
    };
    el.dataset.raf = String(requestAnimationFrame(frame));
  }

  /* ---------------------------------------------------------------------------------------------
   * Anneau de graduations de l'Accueil (ProgressRing : 90 graduations, une par jour)
   * ------------------------------------------------------------------------------------------- */
  const ticks = [];
  const ringSvg = document.querySelector('[data-ring]');
  if (ringSvg) {
    const total = 90;
    for (let i = 0; i < total; i += 1) {
      const angle = (i / total) * Math.PI * 2 - Math.PI / 2;
      const line = document.createElementNS(SVG_NS, 'line');
      line.setAttribute('x1', String(100 + Math.cos(angle) * 84));
      line.setAttribute('y1', String(100 + Math.sin(angle) * 84));
      line.setAttribute('x2', String(100 + Math.cos(angle) * 96));
      line.setAttribute('y2', String(100 + Math.sin(angle) * 96));
      line.setAttribute('class', 'ring__tick');
      ringSvg.appendChild(line);
      ticks.push(line);
    }
  }

  function fillRing(days, lastMilestone) {
    if (!ticks.length) return;
    ticks.forEach((tick) => tick.classList.remove('is-on', 'is-recent'));
    const apply = (i) => {
      ticks[i].classList.add(i >= lastMilestone ? 'is-recent' : 'is-on');
    };
    if (isReduced()) {
      for (let i = 0; i < days; i += 1) apply(i);
      return;
    }
    const step = 1200 / days;
    for (let i = 0; i < days; i += 1) setTimeout(() => apply(i), i * step);
  }

  /* ---------------------------------------------------------------------------------------------
   * Apparition au défilement + déclencheurs (anneau, compteurs, chaîne)
   * ------------------------------------------------------------------------------------------- */
  const onVisible = new Map();
  const observer =
    'IntersectionObserver' in window
      ? new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return;
              entry.target.classList.add('is-visible');
              const callback = onVisible.get(entry.target);
              if (callback) callback();
              observer.unobserve(entry.target);
            });
          },
          { threshold: 0.2, rootMargin: '0px 0px -40px 0px' },
        )
      : null;

  const whenVisible = (el, callback) => {
    if (!el) return;
    if (callback) onVisible.set(el, callback);
    if (observer) observer.observe(el);
    else {
      el.classList.add('is-visible');
      if (callback) callback();
    }
  };

  document.querySelectorAll('[data-reveal]').forEach((el) => whenVisible(el));

  const homeView = document.querySelector('[data-home]');
  let homePlayed = false;
  const playHome = () => {
    if (homePlayed) return;
    homePlayed = true;
    fillRing(47, 30);
    document.querySelectorAll('[data-count]').forEach((el) => {
      animateNumber(el, Number(el.dataset.count), { duration: 1200, format: (n) => String(n) });
    });
    const money = document.querySelector('[data-money]');
    if (money) animateNumber(money, Number(money.dataset.money));
  };
  whenVisible(homeView, playHome);

  /* ---------------------------------------------------------------------------------------------
   * Chaîne qui se brise (intro de Bienvenue : immobile 1 s, tremblement 0,5 s, pause 0,4 s, cassure)
   * ------------------------------------------------------------------------------------------- */
  const chain = document.querySelector('[data-chain]');
  if (chain) {
    const timers = [];
    const shards = chain.querySelectorAll('.shard');
    const clear = () => timers.splice(0).forEach(clearTimeout);
    const setShardStart = () => {
      shards.forEach((shard) => {
        const dx = Number(shard.dataset.dx);
        const dy = Number(shard.dataset.dy);
        const spin = Number(shard.dataset.spin);
        shard.style.transform = `translate(${dx}px, ${dy}px) rotate(${spin}deg) scale(0.4)`;
      });
    };
    let state = 'idle';
    /** Chaîne entière, sans transition (l'image est hors de l'écran). */
    const reset = () => {
      clear();
      chain.classList.add('is-resetting');
      chain.classList.remove('is-broken', 'is-shaking');
      setShardStart();
      void chain.getBoundingClientRect();
      chain.classList.remove('is-resetting');
      state = 'idle';
    };
    const play = () => {
      if (state !== 'idle') return;
      state = 'playing';
      if (isReduced()) {
        chain.classList.add('is-broken');
        return;
      }
      timers.push(setTimeout(() => chain.classList.add('is-shaking'), 1000));
      timers.push(setTimeout(() => chain.classList.remove('is-shaking'), 1500));
      timers.push(setTimeout(() => chain.classList.add('is-broken'), 1900));
    };
    setShardStart();
    if ('IntersectionObserver' in window) {
      // Rejouée à chaque retour : remise à zéro quand l'image a complètement quitté l'écran,
      // lancement quand elle est de nouveau bien visible.
      new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) reset();
            else if (entry.intersectionRatio >= 0.5) play();
          });
        },
        { threshold: [0, 0.5] },
      ).observe(chain);
    } else {
      play();
    }
  }

  /* ---------------------------------------------------------------------------------------------
   * Programme : le fil du Parcours se déroule avec le défilement, jusqu'à la montagne
   * ------------------------------------------------------------------------------------------- */
  const program = document.querySelector('[data-program]');
  if (program) {
    const svg = program.querySelector('.program__thread');
    const track = program.querySelector('.program__track');
    const line = program.querySelector('.program__line');
    const items = Array.from(program.querySelectorAll('.program__item'));
    const summit = program.querySelector('.program__mountain');
    let length = 0;
    let stops = [];

    const segment = (a, b) => {
      const my = (b.y - a.y) / 2;
      return `C${a.x} ${a.y + my} ${b.x} ${b.y - my} ${b.x} ${b.y}`;
    };

    const update = () => {
      if (!length) return;
      let drawn = length;
      if (!isReduced()) {
        const box = program.getBoundingClientRect();
        // Le bout du fil suit une ligne aux deux tiers de la hauteur de l'écran.
        const progress = (window.innerHeight * 0.66 - box.top) / box.height;
        drawn = Math.max(0, Math.min(1, progress * 1.04)) * length;
      }
      line.style.strokeDashoffset = `${Math.max(0, length - drawn)}`;
      items.forEach((item, i) => item.classList.toggle('is-reached', drawn >= stops[i] - 4));
      program.classList.toggle('is-done', drawn >= length - 4);
    };

    /** Courbe par le centre de chaque étape, tangentes verticales (fil sinueux), jusqu'au sommet. */
    const layout = () => {
      const box = program.getBoundingClientRect();
      const center = (el, ratio = 0.5) => {
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2 - box.left, y: r.top + r.height * ratio - box.top };
      };
      const points = items.map((item) => center(item.querySelector('.program__node')));
      points.push(center(summit, 0.6));
      let d = `M${points[0].x} ${points[0].y}`;
      stops = [0];
      let at = 0;
      const probe = document.createElementNS(SVG_NS, 'path');
      for (let i = 1; i < points.length; i += 1) {
        d += ` ${segment(points[i - 1], points[i])}`;
        probe.setAttribute(
          'd',
          `M${points[i - 1].x} ${points[i - 1].y} ${segment(points[i - 1], points[i])}`,
        );
        at += probe.getTotalLength();
        stops.push(at);
      }
      svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
      track.setAttribute('d', d);
      line.setAttribute('d', d);
      length = line.getTotalLength();
      line.style.strokeDasharray = `${length}`;
      update();
    };

    let ticking = false;
    window.addEventListener(
      'scroll',
      () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          ticking = false;
          update();
        });
      },
      { passive: true },
    );
    window.addEventListener('resize', layout);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
    layout();
  }

  /* ---------------------------------------------------------------------------------------------
   * Téléphone : onglets de l'app
   * ------------------------------------------------------------------------------------------- */
  const phone = document.querySelector('[data-phone]');
  if (phone) {
    const tabs = Array.from(phone.querySelectorAll('[role="tab"]'));
    const select = (tab, focus = false) => {
      tabs.forEach((other) => {
        const selected = other === tab;
        other.setAttribute('aria-selected', String(selected));
        other.tabIndex = selected ? 0 : -1;
        const view = document.getElementById(other.getAttribute('aria-controls'));
        if (view) {
          view.classList.toggle('is-active', selected);
          view.hidden = false;
          view.setAttribute('aria-hidden', String(!selected));
        }
      });
      phone.dataset.screen = tab.dataset.screen;
      if (focus) tab.focus();
      if (tab.dataset.screen === 'home') playHome();
    };
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => select(tab));
      tab.addEventListener('keydown', (event) => {
        const keys = { ArrowRight: 1, ArrowLeft: -1 };
        if (event.key in keys) {
          event.preventDefault();
          const next = tabs[(index + keys[event.key] + tabs.length) % tabs.length];
          select(next, true);
        } else if (event.key === 'Home') {
          event.preventDefault();
          select(tabs[0], true);
        } else if (event.key === 'End') {
          event.preventDefault();
          select(tabs[tabs.length - 1], true);
        }
      });
    });
  }

  /* ---------------------------------------------------------------------------------------------
   * Appui prolongé « Aujourd'hui, je ne joue pas » (HoldToConfirm : 2 s)
   * ------------------------------------------------------------------------------------------- */
  const hold = document.querySelector('[data-hold]');
  if (hold) {
    const HOLD_MS = 2000;
    const fill = hold.querySelector('.hold__fill');
    const flood = hold.querySelector('.hold__flood');
    const label = hold.querySelector('.hold__text');
    const result = document.querySelector('[data-hold-result]');
    const circumference = 2 * Math.PI * 101;
    fill.style.strokeDasharray = String(circumference);
    fill.style.strokeDashoffset = String(circumference);
    let start = 0;
    let raf = 0;
    let done = false;
    const initialLabel = label.innerHTML;

    // Confettis dans l'encart (DESIGN.md : couleurs de l'app, positions calculées, pas de hasard).
    const wrap = hold.closest('.hold-wrap');
    const COLORS = [
      'var(--accent)',
      'var(--accent-on-dark)',
      'var(--white)',
      'var(--primary-muted)',
      'var(--on-primary-muted)',
      'var(--accent-subtle)',
      'var(--star-on-primary)',
    ];
    let confetti = null;
    const startConfetti = () => {
      if (!wrap || isReduced()) return;
      stopConfetti();
      confetti = document.createElement('div');
      confetti.className = 'confetti';
      confetti.setAttribute('aria-hidden', 'true');
      const fall = wrap.offsetHeight + 48;
      const count = Math.round(Math.min(70, Math.max(36, wrap.offsetWidth / 14)));
      for (let i = 0; i < count; i += 1) {
        const piece = document.createElement('i');
        const round = i % 4 === 0;
        const duration = 4000 * (0.75 + ((i * 0.381966) % 1) * 0.5);
        piece.style.setProperty('--x', `${(((i * 0.618034 + 0.05) % 1) * 100).toFixed(2)}%`);
        piece.style.setProperty('--w', round ? '8px' : `${6 + (i % 3) * 2}px`);
        piece.style.setProperty('--h', round ? '8px' : `${10 + (i % 4) * 2}px`);
        piece.style.setProperty('--r', round ? '50%' : '2px');
        piece.style.setProperty('--c', COLORS[i % COLORS.length]);
        piece.style.setProperty('--dur', `${Math.round(duration)}ms`);
        piece.style.setProperty('--delay', `${Math.round(((i * 0.7548777) % 1) * 1600)}ms`);
        piece.style.setProperty('--fall', `${fall}px`);
        piece.style.setProperty('--drift', `${((i % 5) - 2) * 14}px`);
        piece.style.setProperty('--rot', `${(i * 47) % 360}deg`);
        confetti.appendChild(piece);
      }
      wrap.prepend(confetti);
      requestAnimationFrame(() => confetti && confetti.classList.add('is-on'));
    };
    const stopConfetti = () => {
      if (confetti) confetti.remove();
      confetti = null;
    };

    const render = (p) => {
      fill.style.strokeDashoffset = String(circumference * (1 - p));
      flood.style.transform = `translateY(${(1 - p) * 100}%)`;
    };
    const finish = () => {
      done = true;
      hold.classList.remove('is-holding');
      hold.classList.add('is-done');
      hold.setAttribute('aria-pressed', 'true');
      render(1);
      label.innerHTML = '<strong>Jour 1</strong><span>C’est parti.</span>';
      if (result) {
        result.textContent =
          'Bravo. Dans l’app, ce geste marque ton engagement, puis chaque soir une journée de plus.';
      }
      if (navigator.vibrate && !isReduced()) navigator.vibrate([20, 120, 20]);
      startConfetti();
    };
    const tick = (now) => {
      const p = Math.min(1, (now - start) / HOLD_MS);
      render(p);
      if (p >= 1) finish();
      else raf = requestAnimationFrame(tick);
    };
    const begin = (event) => {
      if (event) event.preventDefault();
      if (done) {
        // Nouvel essai : remise à zéro.
        done = false;
        hold.classList.remove('is-done');
        hold.setAttribute('aria-pressed', 'false');
        label.innerHTML = initialLabel;
        if (result) result.textContent = '';
        stopConfetti();
        render(0);
        return;
      }
      if (hold.classList.contains('is-holding')) return;
      hold.classList.add('is-holding');
      start = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const cancel = () => {
      if (done || !hold.classList.contains('is-holding')) return;
      cancelAnimationFrame(raf);
      hold.classList.remove('is-holding');
      // Retour rapide au repos (fondu `fast`).
      const from = Math.min(1, (performance.now() - start) / HOLD_MS);
      const t0 = performance.now();
      const back = (now) => {
        const t = Math.min(1, (now - t0) / 250);
        render(from * (1 - t));
        if (t < 1 && !hold.classList.contains('is-holding')) requestAnimationFrame(back);
      };
      requestAnimationFrame(back);
      if (result && from > 0.05 && from < 1) {
        result.textContent = 'Garde le doigt appuyé 2 secondes.';
      }
    };

    hold.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      hold.setPointerCapture(event.pointerId);
      begin(event);
    });
    hold.addEventListener('pointerup', cancel);
    hold.addEventListener('pointercancel', cancel);
    hold.addEventListener('lostpointercapture', cancel);
    hold.addEventListener('contextmenu', (event) => event.preventDefault());
    hold.addEventListener('keydown', (event) => {
      if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) begin(event);
      else if (event.key === ' ' || event.key === 'Enter') event.preventDefault();
    });
    hold.addEventListener('keyup', (event) => {
      if (event.key === ' ' || event.key === 'Enter') cancel();
    });
    hold.addEventListener('blur', cancel);
  }

  /* ---------------------------------------------------------------------------------------------
   * Simulateur : argent gardé (src/domain/money.ts : mois = mise hebdomadaire × 52 / 12)
   * ------------------------------------------------------------------------------------------- */
  const sim = document.querySelector('[data-sim]');
  if (sim) {
    const range = sim.querySelector('input[type="range"]');
    const amount = sim.querySelector('[data-sim-amount]');
    const month = sim.querySelector('[data-sim-month]');
    const quarter = sim.querySelector('[data-sim-90]');
    const year = sim.querySelector('[data-sim-year]');
    const chips = Array.from(sim.querySelectorAll('[data-sim-chip]'));
    const frequencies = { week: 1, month: 12 / 52, day: 7 };
    let frequency = 'week';

    const update = (animate = true) => {
      const value = Number(range.value);
      const weekly = value * frequencies[frequency];
      const fill = ((value - range.min) / (range.max - range.min)) * 100;
      range.style.setProperty('--fill', `${fill}%`);
      amount.textContent = euro.format(value);
      range.setAttribute('aria-valuetext', `${euro.format(value)} euros`);
      const duration = animate ? 450 : 0;
      animateNumber(month, Math.round((weekly * 52) / 12), { duration });
      animateNumber(quarter, Math.round((weekly * 90) / 7), { duration });
      animateNumber(year, Math.round(weekly * 52), { duration });
    };
    range.addEventListener('input', () => update());
    chips.forEach((chip) => {
      chip.addEventListener('click', () => {
        frequency = chip.dataset.simChip;
        chips.forEach((other) => other.setAttribute('aria-pressed', String(other === chip)));
        update();
      });
    });
    update(false);
    let played = false;
    whenVisible(sim, () => {
      if (played) return;
      played = true;
      [month, quarter, year].forEach((el) => {
        el.dataset.current = '0';
      });
      update();
    });
  }

  /* ---------------------------------------------------------------------------------------------
   * Paliers : une plante qui grandit (celebration/illustrations.tsx › MilestoneArt)
   * ------------------------------------------------------------------------------------------- */
  const plantHost = document.querySelector('[data-plant]');
  if (plantHost) {
    const C = {
      success: 'var(--success)',
      deep: 'var(--primary-deep)',
      subtle: 'var(--accent-subtle)',
      accent: 'var(--accent)',
      white: 'var(--white)',
    };
    const G = { x: 60, y: 100 };
    const SPROUTS = [
      {
        stem: 14,
        leaves: [
          [14, -150, 12],
          [14, -30, 12],
        ],
      },
      {
        stem: 26,
        leaves: [
          [12, -160, 14],
          [18, -20, 15],
          [26, -130, 14],
          [26, -50, 14],
        ],
      },
      {
        stem: 40,
        leaves: [
          [10, -165, 15],
          [16, -15, 16],
          [24, -160, 17],
          [30, -20, 17],
          [40, -125, 16],
          [40, -55, 16],
        ],
      },
    ];
    const TREES = [
      { trunk: [5, 30], crown: [[60, 62, 17]] },
      {
        trunk: [6, 36],
        crown: [
          [50, 60, 15],
          [70, 60, 15],
          [60, 48, 17],
        ],
      },
      {
        trunk: [8, 40],
        crown: [
          [44, 58, 18],
          [76, 58, 18],
          [60, 42, 22],
          [60, 62, 18],
        ],
      },
    ];
    const FRUITS = [
      [46, 54],
      [70, 40],
      [76, 62],
      [56, 66],
      [62, 30],
    ];
    const FLOWERS = [
      [40, 46],
      [52, 34],
      [80, 50],
      [66, 54],
      [48, 64],
      [72, 28],
    ];

    const leaf = (x, y, angle, s) =>
      `<path d="M0 0C${s * 0.35} ${-s * 0.42} ${s * 0.85} ${-s * 0.38} ${s} 0C${s * 0.85} ${s * 0.38} ${s * 0.35} ${s * 0.42} 0 0Z" fill="${C.success}" transform="translate(${x} ${y}) rotate(${angle})"/>`;

    const plant = (stage) => {
      if (stage === 0) {
        return `<ellipse cx="${G.x}" cy="${G.y - 4}" rx="8" ry="6" fill="${C.deep}"/><path d="M${G.x - 2} ${G.y - 9}c1-3 3-5 6-6" stroke="${C.success}" stroke-width="3" stroke-linecap="round" fill="none"/>`;
      }
      const sprout = SPROUTS[stage - 1];
      if (sprout) {
        return (
          `<path d="M${G.x} ${G.y}V${G.y - sprout.stem}" stroke="${C.success}" stroke-width="3.4" stroke-linecap="round"/>` +
          sprout.leaves.map(([at, angle, size]) => leaf(G.x, G.y - at, angle, size)).join('')
        );
      }
      const tree = TREES[Math.min(stage - 4, TREES.length - 1)];
      const [w, h] = tree.trunk;
      let out = `<rect x="${G.x - w / 2}" y="${G.y - h}" width="${w}" height="${h}" rx="${w / 2}" fill="${C.deep}"/>`;
      out += tree.crown
        .map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${C.success}"/>`)
        .join('');
      if (stage >= 6) out += `<circle cx="52" cy="40" r="6" fill="${C.white}" opacity="0.35"/>`;
      if (stage === 7) {
        out += FRUITS.map(
          ([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="4.2" fill="${C.accent}"/>`,
        ).join('');
      }
      if (stage === 8) {
        out += FLOWERS.map(
          ([cx, cy]) =>
            `<circle cx="${cx}" cy="${cy}" r="4.6" fill="${C.subtle}"/><circle cx="${cx}" cy="${cy}" r="1.8" fill="${C.accent}"/>`,
        ).join('');
      }
      return out;
    };

    const label = document.querySelector('[data-plant-label]');
    const chips = Array.from(document.querySelectorAll('[data-stage]'));
    const show = (stage) => {
      const sun = stage === 8 ? `<circle cx="92" cy="26" r="11" fill="${C.subtle}"/>` : '';
      plantHost.innerHTML =
        `<svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">${sun}` +
        `<ellipse cx="${G.x}" cy="${G.y + 2}" rx="40" ry="8" fill="${C.subtle}"/>` +
        `<g class="plant-grow">${plant(stage)}</g></svg>`;
      chips.forEach((chip) =>
        chip.setAttribute('aria-pressed', String(Number(chip.dataset.stage) === stage)),
      );
      const chip = chips.find((c) => Number(c.dataset.stage) === stage);
      if (label && chip) label.textContent = `${chip.dataset.long} sans pari`;
    };
    chips.forEach((chip) => chip.addEventListener('click', () => show(Number(chip.dataset.stage))));
    show(4);
  }

  /* ---------------------------------------------------------------------------------------------
   * Pages légales : sommaire qui suit la lecture
   * ------------------------------------------------------------------------------------------- */
  const tocLinks = Array.from(document.querySelectorAll('.toc a[href^="#"]'));
  if (tocLinks.length && 'IntersectionObserver' in window) {
    const byId = new Map(tocLinks.map((link) => [link.getAttribute('href').slice(1), link]));
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          tocLinks.forEach((link) => link.classList.remove('is-current'));
          const link = byId.get(entry.target.id);
          if (link) link.classList.add('is-current');
        });
      },
      { rootMargin: '-20% 0px -70% 0px' },
    );
    byId.forEach((_, id) => {
      const section = document.getElementById(id);
      if (section) spy.observe(section);
    });
  }

  /* Année du pied de page */
  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });
})();
