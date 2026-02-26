/* ============================================================
   leaderboard.js — Ranking Database System
   Handles: player data, sorting, podium, animated counters,
            filter buttons, hover stats, row animations
   ============================================================ */

(function () {
  'use strict';

  /* ---- ONLY RUN ON LEADERBOARD PAGE ---- */
  if (document.documentElement.dataset.page !== 'leaderboard') return;

  /* ---- PLAYER DATA ---- */
  const AVATAR_ICONS = ['◈', '◉', '⬡', '◌', '⚡', '★', '✦', '⚐', '☯', '⌬'];
  const STATUSES = ['elite', 'elite', 'tactical', 'tactical', 'tactical', 'eliminated'];

  const PLAYERS_BASE = [
    { name: 'GHOST_ALPHA',   score: 9420, status: 'elite',    intel: '100%', time: '01:42', avatar: '◈' },
    { name: 'SHADOW_GAMMA',  score: 8850, status: 'elite',    intel: '100%', time: '02:07', avatar: '⬡' },
    { name: 'VIPER_9',       score: 8100, status: 'elite',    intel: '100%', time: '02:31', avatar: '⚡' },
    { name: 'PHANTOM_X',     score: 7440, status: 'tactical', intel: '67%',  time: '03:14', avatar: '◉' },
    { name: 'WRAITH_KILO',   score: 6980, status: 'tactical', intel: '67%',  time: '03:45', avatar: '★' },
    { name: 'NEXUS_CORE',    score: 6320, status: 'tactical', intel: '67%',  time: '04:02', avatar: '✦' },
    { name: 'BINARY_STORM',  score: 5750, status: 'tactical', intel: '33%',  time: '04:30', avatar: '⚐' },
    { name: 'DARK_SIGNAL',   score: 5100, status: 'tactical', intel: '33%',  time: '04:58', avatar: '◌' },
    { name: 'ECHO_FIVE',     score: 3920, status: 'eliminated', intel: '0%', time: '05:22', avatar: '☯' },
    { name: 'ZERO_CELSIUS',  score: 2340, status: 'eliminated', intel: '0%', time: '06:10', avatar: '⌬' },
  ];

  /* ---- STATE ---- */
  let players = JSON.parse(JSON.stringify(PLAYERS_BASE)); // deep copy
  let filteredPlayers = [...players];
  let currentFilter = 'all';

  /* ---- DOM References ---- */
  const lbTableBody   = document.getElementById('lbTableBody');
  const lbTotalRanked = document.getElementById('lbTotalRanked');
  const lbHighScore   = document.getElementById('lbHighScore');
  const lbAvgScore    = document.getElementById('lbAvgScore');
  const lbYourRank    = document.getElementById('lbYourRank');

  /* ---- HELPERS ---- */
  function rand(min, max) { return Math.random() * (max - min) + min; }
  function randInt(min, max) { return Math.floor(rand(min, max + 1)); }

  /* ---- CHECK FOR USER QUIZ SCORE ---- */
  function injectUserScore() {
    const savedScore = localStorage.getItem('nexus-quiz-score');
    const profileStr = localStorage.getItem('nexus-profile');
    const profile    = profileStr ? JSON.parse(profileStr) : null;
    const userName   = profile ? profile.name : 'YOU';

    if (savedScore !== null) {
      const rawScore = parseInt(savedScore);
      const calculated = rawScore * 3140 + randInt(0, 200);
      const statusMap  = ['eliminated', 'tactical', 'tactical', 'elite'];
      const intelMap   = ['0%', '33%', '67%', '100%'];

      const userEntry = {
        name:   userName,
        score:  calculated,
        status: statusMap[rawScore] || 'tactical',
        intel:  intelMap[rawScore]  || '67%',
        time:   '—',
        avatar: '◉',
        isUser: true
      };

      // Insert user and re-sort
      const existing = players.findIndex(p => p.isUser);
      if (existing >= 0) players.splice(existing, 1);
      players.push(userEntry);
      players.sort((a, b) => b.score - a.score);
    }
  }

  /* ---- RENDER PODIUM ---- */
  function renderPodium() {
    const top3 = players.slice(0, 3);
    const slots = [
      { nameId: 'podiumName1', scoreId: 'podiumScore1', avatarId: 'podiumAvatar1' },
      { nameId: 'podiumName2', scoreId: 'podiumScore2', avatarId: 'podiumAvatar2' },
      { nameId: 'podiumName3', scoreId: 'podiumScore3', avatarId: 'podiumAvatar3' },
    ];

    // Arrangement: 2nd place left, 1st center, 3rd right
    const order = [1, 0, 2]; // indices in top3

    order.forEach((playerIdx, slotIdx) => {
      const p   = top3[playerIdx];
      const ids = slots[slotIdx];
      if (!p) return;

      const nameEl   = document.getElementById(ids.nameId);
      const scoreEl  = document.getElementById(ids.scoreId);
      const avatarEl = document.getElementById(ids.avatarId);

      if (nameEl)   nameEl.textContent   = p.name;
      if (avatarEl) avatarEl.textContent = p.avatar;

      if (scoreEl) {
        // Animated score counter
        animateCount(scoreEl, p.score);
      }
    });
  }

  /* ---- ANIMATED COUNTER ---- */
  function animateCount(el, target, duration = 1800) {
    let current = 0;
    const step  = 16;
    const steps = duration / step;
    const inc   = target / steps;
    const timer = setInterval(() => {
      current += inc;
      if (current >= target) {
        current = target;
        clearInterval(timer);
      }
      el.textContent = Math.floor(current).toLocaleString();
    }, step);
  }

  /* ---- RENDER TABLE ROWS ---- */
  function renderRows(list) {
    if (!lbTableBody) return;
    lbTableBody.innerHTML = '';

    list.forEach((p, i) => {
      const globalRank = players.indexOf(p) + 1;
      const row = document.createElement('div');
      row.className = 'lb-row';

      if (globalRank === 1) row.classList.add('rank-1');
      if (globalRank === 2) row.classList.add('rank-2');
      if (globalRank === 3) row.classList.add('rank-3');
      if (p.isUser) row.style.background = 'rgba(0,255,163,0.06)';

      row.style.animationDelay = (i * 0.08) + 's';

      const rankIcon = globalRank === 1 ? '★' : globalRank === 2 ? '◈' : globalRank === 3 ? '◉' : globalRank;

      row.innerHTML = `
        <div class="lb-col-rank">${rankIcon}</div>
        <div class="lb-player-info">
          <div class="lb-avatar">${p.avatar}</div>
          <div>
            <div class="lb-player-name">${p.name}${p.isUser ? ' <span style="color:var(--neon-green);font-size:10px">(YOU)</span>' : ''}</div>
            <div class="lb-player-id">NX-${(i + 1000).toString(16).toUpperCase()}</div>
          </div>
        </div>
        <div class="lb-col-score" id="score-${i}">0</div>
        <div class="lb-col-status">
          <span class="lb-status-badge ${p.status}">${p.status.toUpperCase()}</span>
        </div>
        <div class="lb-col-intel">${p.intel}</div>
        <div class="lb-col-time">${p.time}</div>
      `;

      // Hover reveal tooltip effect
      row.addEventListener('mouseenter', () => {
        row.style.boxShadow = 'inset 0 0 0 1px rgba(0,255,163,0.2)';
      });
      row.addEventListener('mouseleave', () => {
        row.style.boxShadow = '';
      });

      lbTableBody.appendChild(row);

      // Animate score in
      setTimeout(() => {
        const scoreEl = document.getElementById(`score-${i}`);
        if (scoreEl) animateCount(scoreEl, p.score, 1200);
      }, i * 100);
    });
  }

  /* ---- RENDER STATS ---- */
  function renderStats() {
    const total = players.length;
    const high  = players[0] ? players[0].score : 0;
    const avg   = Math.round(players.reduce((a, p) => a + p.score, 0) / total);

    // Find user rank
    const userIdx = players.findIndex(p => p.isUser);
    const yourRank = userIdx >= 0 ? '#' + (userIdx + 1) : '—';

    if (lbTotalRanked) animateCount(lbTotalRanked, total, 1000);
    if (lbHighScore)   animateCount(lbHighScore, high, 1500);
    if (lbAvgScore)    animateCount(lbAvgScore, avg, 1300);
    if (lbYourRank) lbYourRank.textContent = yourRank;
  }

  /* ---- FILTER BUTTONS ---- */
  function initFilters() {
    const filterBtns = document.querySelectorAll('.lb-filter-btn');
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const filter = btn.dataset.filter;
        currentFilter = filter;

        if (filter === 'all') {
          filteredPlayers = [...players];
        } else {
          filteredPlayers = players.filter(p => p.status === filter);
        }

        renderRows(filteredPlayers);
      });
    });
  }

  /* ---- LIVE SCORE SIMULATION ---- */
  function startLiveUpdates() {
    setInterval(() => {
      // Randomly nudge a player's score
      const idx = randInt(3, players.length - 1);
      if (players[idx]) {
        players[idx].score += randInt(5, 40);
        // Re-sort
        players.sort((a, b) => b.score - a.score);
        // Re-apply filter
        if (currentFilter === 'all') {
          filteredPlayers = [...players];
        } else {
          filteredPlayers = players.filter(p => p.status === currentFilter);
        }
        renderRows(filteredPlayers);
        renderPodium();
      }
    }, 7000);
  }

  /* ---- INIT ---- */
  document.addEventListener('DOMContentLoaded', () => {
    injectUserScore();
    players.sort((a, b) => b.score - a.score);
    filteredPlayers = [...players];

    renderPodium();
    renderRows(filteredPlayers);
    renderStats();
    initFilters();
    startLiveUpdates();
  });

})();
