/* ============================================================
   main.js — Core Shared Logic
   Handles: particles, cursor, navbar, scroll reveal,
            boot screen, terminal, stats counter, page transitions,
            profile page, about page
   ============================================================ */

(function () {
  'use strict';

  /* ==========================================================
     UTILITY HELPERS
     ========================================================== */
  function $(id)    { return document.getElementById(id); }
  function $$(sel)  { return document.querySelectorAll(sel); }
  function rand(min, max) { return Math.random() * (max - min) + min; }
  function randInt(min, max) { return Math.floor(rand(min, max + 1)); }

  /* ==========================================================
     1. PARTICLE CANVAS BACKGROUND
     ========================================================== */
  function initParticles() {
    const canvas = $('particle-canvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    let W = 0, H = 0;
    const particles = [];
    const NUM_PARTICLES = 80;
    let animId;

    function resize() {
      W = canvas.width  = window.innerWidth;
      H = canvas.height = window.innerHeight;
    }

    function spawnParticle(i) {
      return {
        x: rand(0, W),
        y: rand(0, H),
        r: rand(0.5, 2.2),
        vx: rand(-0.4, 0.4),
        vy: rand(-0.6, -0.15),
        alpha: rand(0.2, 0.8),
        fadeDir: Math.random() > 0.5 ? 1 : -1,
        color: Math.random() > 0.6
          ? 'rgba(0,255,163,'
          : 'rgba(0,194,255,'
      };
    }

    function initParticlesArray() {
      particles.length = 0;
      for (let i = 0; i < NUM_PARTICLES; i++) {
        particles.push(spawnParticle(i));
      }
    }

    function drawParticles() {
      ctx.clearRect(0, 0, W, H);

      // Draw connection lines between nearby particles
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 130) {
            const opacity = (1 - dist / 130) * 0.12;
            ctx.beginPath();
            ctx.strokeStyle = `rgba(0,255,163,${opacity})`;
            ctx.lineWidth = 0.5;
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }

      // Draw particles
      particles.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color + p.alpha + ')';
        ctx.fill();
      });
    }

    function updateParticles() {
      particles.forEach(p => {
        p.x  += p.vx;
        p.y  += p.vy;
        p.alpha += p.fadeDir * 0.004;

        if (p.alpha <= 0.1 || p.alpha >= 0.9) p.fadeDir *= -1;

        // Wrap around edges
        if (p.x < -5)  p.x = W + 5;
        if (p.x > W + 5) p.x = -5;
        if (p.y < -5)  p.y = H + 5;
        if (p.y > H + 5) p.y = -5;
      });
    }

    function loop() {
      drawParticles();
      updateParticles();
      animId = requestAnimationFrame(loop);
    }

    resize();
    initParticlesArray();
    loop();

    window.addEventListener('resize', () => {
      resize();
      initParticlesArray();
    });
  }

  /* ==========================================================
     2. CUSTOM CURSOR TRAIL
     ========================================================== */
  function initCursor() {
    const trail = $('cursorTrail');
    const ring  = $('cursorRing');
    if (!trail || !ring) return;

    let mouseX = -100, mouseY = -100;
    let ringX  = -100, ringY  = -100;

    document.addEventListener('mousemove', e => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      trail.style.left = mouseX + 'px';
      trail.style.top  = mouseY + 'px';
    });

    // Smooth ring following
    function animRing() {
      ringX += (mouseX - ringX) * 0.12;
      ringY += (mouseY - ringY) * 0.12;
      ring.style.left = ringX + 'px';
      ring.style.top  = ringY + 'px';
      requestAnimationFrame(animRing);
    }
    animRing();

    // Expand ring on hoverable elements
    document.addEventListener('mouseover', e => {
      if (e.target.matches('a,button,.btn,.nav-link,.quiz-option,.lb-row,.nav-card')) {
        ring.style.width  = '50px';
        ring.style.height = '50px';
        ring.style.borderColor = 'rgba(0,255,163,0.8)';
        trail.style.width = '0';
        trail.style.height = '0';
      }
    });

    document.addEventListener('mouseout', e => {
      if (e.target.matches('a,button,.btn,.nav-link,.quiz-option,.lb-row,.nav-card')) {
        ring.style.width  = '30px';
        ring.style.height = '30px';
        ring.style.borderColor = 'rgba(0,255,163,0.5)';
        trail.style.width = '8px';
        trail.style.height = '8px';
      }
    });
  }

  /* ==========================================================
     3. HAMBURGER MOBILE MENU
     ========================================================== */
  function initMobileNav() {
    const hamburger = $('hamburger');
    const mobileNav = $('mobileNav');
    if (!hamburger || !mobileNav) return;

    hamburger.addEventListener('click', () => {
      hamburger.classList.toggle('open');
      mobileNav.classList.toggle('open');
    });

    // Close on link click
    mobileNav.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', () => {
        hamburger.classList.remove('open');
        mobileNav.classList.remove('open');
      });
    });
  }

  /* ==========================================================
     4. SCROLL REVEAL ANIMATIONS
     ========================================================== */
  function initScrollReveal() {
    const revealEls = $$('.reveal, .reveal-left, .reveal-right, .reveal-scale');
    if (!revealEls.length) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

    revealEls.forEach(el => observer.observe(el));
  }

  /* ==========================================================
     5. PAGE TRANSITION
     ========================================================== */
  function initPageTransitions() {
    const overlay = $('pageTransition');
    if (!overlay) return;

    // Fade out overlay on page load
    overlay.classList.remove('fade-in');

    // Intercept navigation links for smooth exit
    document.querySelectorAll('a[href]').forEach(link => {
      const href = link.getAttribute('href');
      // Only intercept same-site relative links (not anchors, not external)
      if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto')) return;
      if (!href.endsWith('.html') && !href.endsWith('/')) return;

      link.addEventListener('click', e => {
        e.preventDefault();
        overlay.classList.add('fade-in');
        setTimeout(() => { window.location.href = href; }, 350);
      });
    });
  }

  /* ==========================================================
     6. ANIMATED NUMBER COUNTER
     ========================================================== */
  function animateCounter(el, target, duration = 1500) {
    let start = 0;
    const step = 16;
    const steps = duration / step;
    const increment = target / steps;
    let current = 0;

    const timer = setInterval(() => {
      current += increment;
      if (current >= target) {
        current = target;
        clearInterval(timer);
      }
      // Format with commas
      el.textContent = Math.floor(current).toLocaleString();
    }, step);
  }

  function initCounters() {
    const counters = $$('[data-count]');
    if (!counters.length) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const el = entry.target;
          const target = parseInt(el.dataset.count, 10);
          animateCounter(el, target);
          observer.unobserve(el);
        }
      });
    }, { threshold: 0.5 });

    counters.forEach(c => observer.observe(c));
  }

  /* ==========================================================
     7. BOOT SCREEN SEQUENCE (index.html only)
     ========================================================== */
  function initBootScreen() {
    const bootScreen    = $('bootScreen');
    const mainInterface = $('mainInterface');
    if (!bootScreen || !mainInterface) return;

    const typedText    = $('bootTypedText');
    const bootLog      = $('bootLog');
    const progressBar  = $('bootProgressBar');
    const progressPct  = $('bootProgressPct');

    const SEQUENCES = [
      'Initializing Nexus Core...',
      'Loading Survival Matrix...',
      'Connecting to AI Command...',
      'NEXUS TRAIL — ONLINE'
    ];

    const LOG_LINES = [
      { text: '[SYS]  Kernel initialized', type: 'ok' },
      { text: '[NET]  Establishing secure channel...', type: '' },
      { text: '[AI]   Neural network loaded (v2.7)', type: 'ok' },
      { text: '[WARN] Threat level elevated in Sector 7', type: 'warn' },
      { text: '[DB]   Participant database: 2,847 active', type: 'ok' },
      { text: '[BOOT] All systems nominal — launching interface', type: 'ok' },
    ];

    let seqIndex = 0;
    let charIndex = 0;
    let logIndex  = 0;

    // Typing function
    function typeNextChar() {
      const currentSeq = SEQUENCES[seqIndex];
      if (charIndex < currentSeq.length) {
        typedText.textContent += currentSeq[charIndex];
        charIndex++;
        setTimeout(typeNextChar, 50);
      } else {
        // Move to next sequence after pause
        setTimeout(() => {
          seqIndex++;
          charIndex = 0;
          typedText.textContent = '';
          if (seqIndex < SEQUENCES.length) {
            typeNextChar();
          }
        }, 700);
      }
    }

    // Log lines appear progressively
    function showLogLine(index) {
      if (index >= LOG_LINES.length) return;
      const line = LOG_LINES[index];
      const span = document.createElement('span');
      span.className = 'boot-log-line';

      let prefix = '';
      if (line.type === 'ok')   prefix = '<span class="ok">✓ </span>';
      if (line.type === 'warn') prefix = '<span class="warn">⚠ </span>';
      if (line.type === 'err')  prefix = '<span class="err">✕ </span>';

      span.innerHTML = prefix + line.text;
      bootLog.appendChild(span);

      requestAnimationFrame(() => {
        setTimeout(() => span.classList.add('visible'), 20);
      });
    }

    // Progress bar animation
    function animateProgress() {
      let pct = 0;
      const interval = setInterval(() => {
        pct += randInt(1, 5);
        if (pct >= 100) pct = 100;

        progressBar.style.width = pct + '%';
        progressPct.textContent = pct + '%';

        // Spawn log lines at certain percentages
        const thresholds = [15, 30, 45, 58, 75, 90];
        if (logIndex < thresholds.length && pct >= thresholds[logIndex]) {
          showLogLine(logIndex);
          logIndex++;
        }

        if (pct >= 100) {
          clearInterval(interval);
          // Small delay then reveal main interface
          setTimeout(revealInterface, 800);
        }
      }, 80);
    }

    function revealInterface() {
      bootScreen.classList.add('hidden');

      setTimeout(() => {
        bootScreen.style.display = 'none';
        mainInterface.style.opacity = '1';
        mainInterface.style.pointerEvents = 'auto';
        mainInterface.style.transition = 'opacity 0.6s ease';

        // Trigger scroll reveal after boot
        setTimeout(initScrollReveal, 100);
        setTimeout(initCounters, 200);
      }, 800);
    }

    // Check if already booted this session
    if (sessionStorage.getItem('nexus-booted')) {
      bootScreen.style.display = 'none';
      mainInterface.style.opacity = '1';
      mainInterface.style.pointerEvents = 'auto';
      initScrollReveal();
      initCounters();
      return;
    }

    sessionStorage.setItem('nexus-booted', '1');

    // Start sequence
    setTimeout(typeNextChar, 400);
    setTimeout(animateProgress, 600);
  }

  /* ==========================================================
     8. LIVE TERMINAL LOG (index.html)
     ========================================================== */
  function initTerminalLog() {
    const body = $('terminalBody');
    if (!body) return;

    const EVENTS = [
      ['INFO', 'Participant NX-4821 entered Sector Alpha-7'],
      ['OK',   'Biometric scan complete — status CLEAR'],
      ['WARN', 'Threat index elevated: Zone 3 proximity breach'],
      ['OK',   'Intel assessment submitted — score: 91%'],
      ['INFO', 'Leaderboard updated — rank shift detected'],
      ['WARN', 'Sector 7 oxygen levels: 62% — monitoring'],
      ['OK',   'Mission timer synchronised across nodes'],
      ['INFO', 'New participant registered: SHADOW_GAMMA'],
      ['WARN', 'Neural scan anomaly detected — reviewing'],
      ['OK',   'AI Core: All systems nominal'],
      ['INFO', 'Round 2 initialisation queued'],
      ['OK',   'Rank DB synced: 2,847 participants active'],
    ];

    let idx = 0;

    function addLine() {
      const event = EVENTS[idx % EVENTS.length];
      idx++;

      const now = new Date();
      const time = now.getHours().toString().padStart(2,'0') + ':' +
                   now.getMinutes().toString().padStart(2,'0') + ':' +
                   now.getSeconds().toString().padStart(2,'0');

      const row = document.createElement('div');
      row.className = 'terminal-line';

      let tagClass = 'terminal-tag-info';
      if (event[0] === 'OK')   tagClass = 'terminal-tag-ok';
      if (event[0] === 'WARN') tagClass = 'terminal-tag-warn';
      if (event[0] === 'ERR')  tagClass = 'terminal-tag-err';

      row.innerHTML = `
        <span class="terminal-time">${time}</span>
        <span class="${tagClass}">[${event[0]}]</span>
        <span class="terminal-msg">${event[1]}</span>
      `;

      body.appendChild(row);

      // Auto-scroll
      body.scrollTop = body.scrollHeight;

      // Keep max 20 lines
      while (body.children.length > 20) {
        body.removeChild(body.firstChild);
      }
    }

    // Add initial lines
    for (let i = 0; i < 5; i++) addLine();

    // Continue adding lines
    setInterval(addLine, 2500 + randInt(0, 1000));
  }

  /* ==========================================================
     9. HERO HUD — WAVE CANVAS
     ========================================================== */
  function initWaveCanvas() {
    const canvas = $('waveCanvas');
    if (!canvas) return;

    const ctx  = canvas.getContext('2d');
    const W    = canvas.width  = canvas.offsetWidth;
    const H    = canvas.height = canvas.offsetHeight || 48;
    let   tick = 0;

    function drawWave() {
      ctx.clearRect(0, 0, W, H);

      // Wave 1 (green)
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(0,255,163,0.6)';
      ctx.lineWidth = 1.5;
      for (let x = 0; x <= W; x++) {
        const y = H / 2 + Math.sin((x / W) * 8 * Math.PI + tick) * (H * 0.25) +
                           Math.sin((x / W) * 4 * Math.PI + tick * 0.7) * (H * 0.1);
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Wave 2 (blue)
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(0,194,255,0.4)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= W; x++) {
        const y = H / 2 + Math.sin((x / W) * 6 * Math.PI + tick * 1.2 + 1) * (H * 0.2);
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();

      tick += 0.04;
      requestAnimationFrame(drawWave);
    }

    drawWave();
  }

  /* ==========================================================
     10. METRIC UPDATES (index.html)
     ========================================================== */
  function initMetricUpdates() {
    const survivorEl = $('metricSurvivors');
    const timerEl    = $('metricTimer');
    const threatEl   = $('metricThreat');

    if (!survivorEl) return;

    let survivors = 2847;
    let threatVal  = 7.3;
    let seconds    = 12 * 60 + 34;

    setInterval(() => {
      // Simulate survivor fluctuation
      survivors += randInt(-3, 1);
      survivorEl.textContent = survivors.toLocaleString();

      // Threat index drift
      threatVal += (Math.random() - 0.5) * 0.3;
      threatVal  = Math.max(3, Math.min(9.9, threatVal));
      if (threatEl) threatEl.textContent = threatVal.toFixed(1);

      // Count down timer display
      if (seconds > 0) seconds--;
      const m = Math.floor(seconds / 60).toString().padStart(2,'0');
      const s = (seconds % 60).toString().padStart(2,'0');
      if (timerEl) timerEl.textContent = `${m}:${s}`;
    }, 1000);
  }

  /* ==========================================================
     11. PROFILE PAGE LOGIC
     ========================================================== */
  function initProfilePage() {
    if (document.documentElement.dataset.page !== 'profile') return;

    const PROFILE_KEY = 'nexus-profile';

    // Load or create default profile
    let profile = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null') || {
      name: 'GHOST_ALPHA',
      joined: new Date().toISOString().split('T')[0],
      xp: 2450,
      level: 12,
      quizScore: null
    };

    // Apply quiz score if exists
    const qScore = localStorage.getItem('nexus-quiz-score');
    if (qScore !== null) {
      profile.quizScore = parseInt(qScore);
      profile.xp += profile.quizScore * 100;
      localStorage.removeItem('nexus-quiz-score');
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    }

    function renderProfile() {
      const nameDisplay = $('profileNameDisplay');
      const profileId   = $('profileId');
      const profileJoin = $('profileJoined');
      const xpLabel     = $('profileXpLabel');
      const xpBar       = $('profileXpBar');
      const levelEl     = $('profileLevel');
      const nextLevEl   = $('profileNextLevel');
      const intelBar    = $('intelScoreBar');

      if (nameDisplay) nameDisplay.textContent = profile.name;
      if (profileJoin) profileJoin.textContent = profile.joined;

      // XP calculation
      const xpForNext = (profile.level + 1) * 500;
      const xpBase    = profile.level * 500;
      const xpProgress = Math.min(100, ((profile.xp - xpBase) / (xpForNext - xpBase)) * 100);

      if (xpLabel) xpLabel.textContent = `${profile.xp.toLocaleString()} / ${xpForNext.toLocaleString()} XP`;
      if (levelEl) levelEl.textContent = profile.level;
      if (nextLevEl) nextLevEl.textContent = profile.level + 1;

      setTimeout(() => {
        if (xpBar) xpBar.style.width = xpProgress + '%';
        if (intelBar && profile.quizScore !== null) {
          intelBar.style.width = (profile.quizScore / 3 * 100) + '%';
        }
      }, 600);

      // Generate player ID from name
      const id = 'NX-' + profile.name.slice(0,2).toUpperCase() + '-' +
                 Math.abs(profile.name.split('').reduce((a,c) => a + c.charCodeAt(0), 0)).toString(16).toUpperCase().slice(0,4);
      if (profileId) profileId.textContent = id;
    }

    renderProfile();

    // Edit name functionality
    const editBtn     = $('editNameBtn');
    const saveBtn     = $('saveNameBtn');
    const nameDisplay = $('profileNameDisplay');
    const nameEdit    = $('profileNameEdit');
    const nameInput   = $('profileNameInput');

    if (editBtn) {
      editBtn.addEventListener('click', () => {
        nameDisplay.style.display = 'none';
        nameEdit.style.display    = 'flex';
        editBtn.style.display     = 'none';
        nameInput.value           = profile.name;
        nameInput.focus();
        nameInput.select();
      });
    }

    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        const newName = (nameInput.value.trim() || profile.name).toUpperCase().replace(/\s+/g, '_');
        profile.name = newName;
        localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
        nameDisplay.style.display = '';
        nameEdit.style.display    = 'none';
        editBtn.style.display     = '';
        renderProfile();
      });
    }

    if (nameInput) {
      nameInput.addEventListener('keypress', e => {
        if (e.key === 'Enter') saveBtn && saveBtn.click();
      });
    }

    // Render missions
    const missions = [
      { icon: '◈', name: 'SECTOR ALPHA',   desc: 'Survive the Alpha sector',    pct: 100, status: 'complete', color: 'var(--neon-green)'  },
      { icon: '⚡', name: 'INTEL TRIAL',    desc: 'Complete cognitive test',     pct: profile.quizScore !== null ? 100 : 0, status: profile.quizScore !== null ? 'complete' : 'active', color: 'var(--neon-blue)' },
      { icon: '★',  name: 'ELITE RANK',     desc: 'Reach top 10 leaderboard',   pct: 45,  status: 'active',   color: 'var(--warning-amber)'},
      { icon: '◉',  name: 'GHOST PROTOCOL', desc: 'Complete 5 arena missions',  pct: 60,  status: 'active',   color: 'var(--neon-green)'  },
      { icon: '⬡',  name: 'NEXUS MASTER',   desc: 'Unlock all clearances',       pct: 0,   status: 'locked',   color: 'var(--text-muted)'  },
      { icon: '◌',  name: 'PHANTOM ZONE',   desc: 'Discover hidden sector',      pct: 0,   status: 'locked',   color: 'var(--text-muted)'  },
    ];

    const missionList = $('missionList');
    if (missionList) {
      const completedCount = missions.filter(m => m.status === 'complete').length;
      const pctEl = $('missionCompletePct');
      if (pctEl) pctEl.textContent = Math.round(completedCount / missions.length * 100) + '% COMPLETE';

      missions.forEach((m, i) => {
        const el = document.createElement('div');
        el.className = 'mission-item';
        el.style.animationDelay = (i * 0.1) + 's';
        el.innerHTML = `
          <div class="mission-icon" style="color:${m.color}">${m.icon}</div>
          <div class="mission-info">
            <div class="mission-name">${m.name}</div>
            <div class="mission-desc">${m.desc}</div>
          </div>
          <div class="mission-bar-wrap">
            <div class="mission-bar-fill" style="width:0%;background:${m.color};transition:width 1.2s ${i*0.1}s ease" data-w="${m.pct}"></div>
          </div>
          <div class="mission-status ${m.status}">${m.status.toUpperCase()}</div>
        `;
        missionList.appendChild(el);
      });

      // Animate bars
      setTimeout(() => {
        missionList.querySelectorAll('.mission-bar-fill').forEach(bar => {
          bar.style.width = bar.dataset.w + '%';
        });
      }, 600);
    }

    // Render badges
    const badges = [
      { icon: '★', name: 'FIRST RUN',   earned: true  },
      { icon: '◈', name: 'ALPHA PASS',  earned: true  },
      { icon: '⚡', name: 'INTEL ACE',   earned: profile.quizScore === 3 },
      { icon: '◉', name: 'SURVIVOR',    earned: true  },
      { icon: '⬡', name: 'ARENA PRO',   earned: false },
      { icon: '◌', name: 'PHANTOM',     earned: false },
      { icon: '⚐', name: 'ELITE',       earned: false },
      { icon: '☯', name: 'NEXUS CORE',  earned: false },
      { icon: '⌬', name: 'MASTER',      earned: false },
      { icon: '✦', name: 'LEGENDARY',   earned: false },
    ];

    const badgesGrid = $('badgesGrid');
    if (badgesGrid) {
      badges.forEach(b => {
        const el = document.createElement('div');
        el.className = 'badge-item ' + (b.earned ? 'earned' : 'locked');
        el.innerHTML = `
          <div class="badge-icon-wrap">${b.icon}</div>
          <div class="badge-name">${b.name}</div>
        `;
        badgesGrid.appendChild(el);
      });
    }

    // Animate stat circles
    setTimeout(() => {
      document.querySelectorAll('.stat-fill').forEach(el => {
        // Trigger CSS transition by reading and re-setting stroke-dashoffset
        const pct = parseFloat(getComputedStyle(el).getPropertyValue('--pct')) || 0;
        const circumference = 213.6;
        el.style.strokeDashoffset = circumference - (circumference * pct / 100);
      });
    }, 700);
  }

  /* ==========================================================
     12. ABOUT PAGE EXTRAS
     ========================================================== */
  function initAboutPage() {
    if (document.documentElement.dataset.page !== 'about') return;
    const buildEl = $('aboutBuildDate');
    if (buildEl) {
      buildEl.textContent = 'NEXUS-' + new Date().getFullYear() + '-ALPHA-7';
    }
  }

  /* ==========================================================
     INIT ALL ON DOM READY
     ========================================================== */
  document.addEventListener('DOMContentLoaded', () => {
    initParticles();
    initCursor();
    initMobileNav();
    initPageTransitions();
    initScrollReveal();
    initCounters();

    // Page-specific
    initBootScreen();
    initTerminalLog();
    initWaveCanvas();
    initMetricUpdates();
    initProfilePage();
    initAboutPage();
  });

})();
