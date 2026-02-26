/* ============================================================
   timer.js — Arena Countdown Survival Monitor
   Handles: circular SVG timer, event log, telemetry,
            sector map, alert state, score tracking
   ============================================================ */

(function () {
  'use strict';

  /* ---- ONLY RUN ON ARENA PAGE ---- */
  if (document.documentElement.dataset.page !== 'arena') return;

  /* ---- DOM References ---- */
  const timerDisplay     = document.getElementById('timerDisplay');
  const timerCircle      = document.getElementById('timerCircle');
  const timerHolo        = document.getElementById('timerHolo');
  const timerStatusBadge = document.getElementById('timerStatusBadge');
  const missionStatus    = document.getElementById('missionStatusText');
  const startBtn         = document.getElementById('timerStart');
  const pauseBtn         = document.getElementById('timerPause');
  const resetBtn         = document.getElementById('timerReset');
  const logBody          = document.getElementById('arenaLogBody');
  const dangerAlert      = document.getElementById('dangerAlert');
  const alertMsg         = document.getElementById('alertMsg');
  const scoreEl          = document.getElementById('arenaScore');
  const survivorsEl      = document.getElementById('arenaSurvivors');
  const eliminatedEl     = document.getElementById('arenaEliminated');
  const roundEl          = document.getElementById('arenaRound');

  /* ---- TIMER STATE ---- */
  const TOTAL_SECONDS   = 10 * 60; // 10 minutes
  const CIRCUMFERENCE   = 2 * Math.PI * 96; // r=96 SVG circle
  let   timeRemaining   = TOTAL_SECONDS;
  let   isRunning       = false;
  let   isPaused        = false;
  let   intervalId      = null;
  let   score           = 0;
  let   survivors       = 2847;
  let   eliminated      = 98;
  let   round           = 1;
  let   scoreInterval   = null;
  let   telemetryInterval = null;

  /* ---- SVG GRADIENT DEFS ---- */
  (function injectSVGDefs() {
    const svg = document.querySelector('.timer-svg');
    if (!svg) return;
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    defs.innerHTML = `
      <linearGradient id="timerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%"   stop-color="#00FFA3"/>
        <stop offset="100%" stop-color="#00C2FF"/>
      </linearGradient>`;
    svg.insertBefore(defs, svg.firstChild);
  })();

  /* ---- HELPERS ---- */
  function rand(min, max) { return Math.random() * (max - min) + min; }
  function randInt(min, max) { return Math.floor(rand(min, max + 1)); }

  function formatTime(seconds) {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  /* ---- CIRCLE PROGRESS UPDATE ---- */
  function updateCircle() {
    if (!timerCircle) return;
    const progress = timeRemaining / TOTAL_SECONDS;
    const dashOffset = CIRCUMFERENCE * (1 - progress);
    timerCircle.style.strokeDasharray  = CIRCUMFERENCE;
    timerCircle.style.strokeDashoffset = dashOffset;
  }

  /* ---- DISPLAY UPDATE ---- */
  function updateDisplay() {
    if (timerDisplay) timerDisplay.textContent = formatTime(timeRemaining);
    updateCircle();
  }

  /* ---- ALERT SYSTEM ---- */
  function setAlertState(level) {
    // level: 'normal' | 'warning' | 'danger' | 'critical'
    timerHolo.classList.remove('alert');

    if (missionStatus) {
      missionStatus.className = 'timer-status-text';
    }

    switch (level) {
      case 'warning':
        if (missionStatus) {
          missionStatus.textContent = '⚠ CAUTION — MISSION TIME DEPLETING';
          missionStatus.classList.add('warning');
        }
        if (timerStatusBadge) {
          timerStatusBadge.textContent = 'WARNING';
          timerStatusBadge.style.color = 'var(--warning-amber)';
        }
        break;

      case 'danger':
        timerHolo.classList.add('alert');
        document.body.classList.add('timer-alert');
        if (missionStatus) {
          missionStatus.textContent = '⚠⚠ CRITICAL — UNDER 60 SECONDS';
          missionStatus.classList.add('danger');
        }
        if (timerStatusBadge) {
          timerStatusBadge.textContent = 'CRITICAL';
          timerStatusBadge.style.color = 'var(--alert-red)';
        }
        if (dangerAlert) {
          dangerAlert.style.display = 'block';
          if (alertMsg) alertMsg.textContent = 'Less than 60 seconds remaining!';
        }
        break;

      case 'critical':
        // Under 10 seconds
        if (alertMsg) alertMsg.textContent = '🔴 FINAL COUNTDOWN — BRACE FOR IMPACT';
        timerCircle.style.stroke = '#FF3B3B';
        break;

      case 'done':
        timerHolo.classList.remove('alert');
        document.body.classList.remove('timer-alert');
        if (missionStatus) {
          missionStatus.textContent = '● MISSION COMPLETE — TIME EXPIRED';
          missionStatus.classList.add('done');
        }
        if (timerStatusBadge) {
          timerStatusBadge.textContent = 'EXPIRED';
          timerStatusBadge.style.color = 'var(--neon-blue)';
        }
        if (dangerAlert) dangerAlert.style.display = 'none';
        break;

      default:
        // normal
        document.body.classList.remove('timer-alert');
        if (missionStatus) missionStatus.textContent = '◈ MISSION ACTIVE — TIMER RUNNING';
        if (timerStatusBadge) {
          timerStatusBadge.textContent = 'ACTIVE';
          timerStatusBadge.style.color = 'var(--neon-green)';
        }
        if (dangerAlert) dangerAlert.style.display = 'none';
    }
  }

  /* ---- EVENT LOG ---- */
  const EVENT_POOL = [
    ['ok',   'Biometric scan complete — status CLEAR'],
    ['warn', 'Sector 4 threat elevated — monitoring'],
    ['ok',   'Participant NX-' + randInt(1000,9999) + ' status: ACTIVE'],
    ['crit', 'Zone 3 breach detected!'],
    ['ok',   'Intel uplink established'],
    ['warn', 'Stamina index dropping — Zone 5'],
    ['ok',   'Command signal acquired'],
    ['warn', 'Oxygen alert: Sector 7 below threshold'],
    ['ok',   'Shield regeneration complete'],
    ['crit', 'Elimination event logged'],
  ];

  let eventPoolIndex = 0;

  function addLogEntry(type, text) {
    if (!logBody) return;
    const now = new Date();
    const time = now.getHours().toString().padStart(2,'0') + ':' +
                 now.getMinutes().toString().padStart(2,'0') + ':' +
                 now.getSeconds().toString().padStart(2,'0');

    const row = document.createElement('div');
    row.className = 'arena-log-entry';
    row.innerHTML = `
      <span class="log-time">${time}</span>
      <span class="log-${type}">[${type.toUpperCase()}]</span>
      <span class="log-event">${text}</span>
    `;
    logBody.appendChild(row);
    logBody.scrollTop = logBody.scrollHeight;

    while (logBody.children.length > 30) {
      logBody.removeChild(logBody.firstChild);
    }
  }

  /* ---- TELEMETRY SIMULATION ---- */
  const TELEM_IDS = ['oxyBar','stamBar','threatBar','intelBar','shieldBar'];
  const TELEM_VAL = ['oxyVal','stamVal','threatVal','intelVal','shieldVal'];
  const TELEM_VALS = [87, 63, 45, 92, 34];
  const TELEM_DIRS = [1, 1, -1, 1, -1];

  function updateTelemetry() {
    TELEM_VALS.forEach((val, i) => {
      TELEM_VALS[i] += TELEM_DIRS[i] * rand(0.3, 1.5);
      if (TELEM_VALS[i] >= 99) TELEM_DIRS[i] = -1;
      if (TELEM_VALS[i] <= 5)  TELEM_DIRS[i] =  1;
      TELEM_VALS[i] = Math.max(5, Math.min(99, TELEM_VALS[i]));

      const bar = document.getElementById(TELEM_IDS[i]);
      const lbl = document.getElementById(TELEM_VAL[i]);
      if (bar) bar.style.width = TELEM_VALS[i].toFixed(0) + '%';
      if (lbl) lbl.textContent = TELEM_VALS[i].toFixed(0) + '%';
    });
  }

  /* ---- SECTOR MAP ---- */
  function initSectorMap() {
    const map = document.getElementById('sectorMap');
    if (!map) return;

    const TOTAL_CELLS = 36; // 6x6
    const PLAYER_CELL = 8;

    for (let i = 0; i < TOTAL_CELLS; i++) {
      const cell = document.createElement('div');
      cell.className = 'sector-cell';
      cell.dataset.index = i;
      if (i === PLAYER_CELL) cell.classList.add('player');
      else if (randInt(0,5) === 0) cell.classList.add('danger');
      else if (randInt(0,4) === 0) cell.classList.add('active');
      map.appendChild(cell);
    }

    // Animate player movement
    let playerPos = PLAYER_CELL;
    setInterval(() => {
      const cells = map.querySelectorAll('.sector-cell');
      cells[playerPos].classList.remove('player');

      const moves = [-6, 6, -1, 1];
      let newPos = playerPos + moves[randInt(0, moves.length - 1)];
      newPos = Math.max(0, Math.min(TOTAL_CELLS - 1, newPos));
      playerPos = newPos;

      cells[playerPos].classList.add('player');
    }, 3000);
  }

  /* ---- SCORE COUNTER ---- */
  function startScoring() {
    scoreInterval = setInterval(() => {
      score += randInt(1, 3);
      if (scoreEl) scoreEl.textContent = score;

      // Fluctuate survivors / eliminated
      survivors -= randInt(0, 1);
      eliminated += randInt(0, 1);
      if (survivorsEl) survivorsEl.textContent = survivors.toLocaleString();
      if (eliminatedEl) eliminatedEl.textContent = eliminated;
    }, 3000);
  }

  /* ---- TIMER TICK ---- */
  function tick() {
    if (timeRemaining <= 0) {
      stopTimer(true);
      return;
    }

    timeRemaining--;
    updateDisplay();

    // Log event randomly
    if (Math.random() < 0.08) {
      const ev = EVENT_POOL[eventPoolIndex % EVENT_POOL.length];
      eventPoolIndex++;
      addLogEntry(ev[0], ev[1]);
    }

    // Alert levels
    if (timeRemaining === 0) {
      setAlertState('done');
    } else if (timeRemaining <= 10) {
      setAlertState('critical');
    } else if (timeRemaining <= 60) {
      setAlertState('danger');
    } else if (timeRemaining <= 120) {
      setAlertState('warning');
    }
  }

  /* ---- TIMER CONTROLS ---- */
  function startTimer() {
    if (isRunning) return;
    isRunning = true;
    isPaused  = false;

    setAlertState('normal');
    addLogEntry('ok', 'Mission timer started — GOOD LUCK');
    startBtn.disabled = true;
    pauseBtn.disabled = false;

    startScoring();
    telemetryInterval = setInterval(updateTelemetry, 1500);
    intervalId = setInterval(tick, 1000);
  }

  function pauseTimer() {
    if (!isRunning) return;

    if (isPaused) {
      // Resume
      isPaused = false;
      intervalId = setInterval(tick, 1000);
      pauseBtn.textContent = '⏸ PAUSE';
      addLogEntry('warn', 'Timer resumed');
    } else {
      // Pause
      isPaused = true;
      clearInterval(intervalId);
      pauseBtn.textContent = '▶ RESUME';
      addLogEntry('warn', 'Timer paused by operator');
    }
  }

  function stopTimer(expired = false) {
    isRunning = false;
    isPaused  = false;
    clearInterval(intervalId);
    clearInterval(scoreInterval);
    clearInterval(telemetryInterval);

    startBtn.disabled = false;
    pauseBtn.disabled = true;

    if (expired) {
      setAlertState('done');
      addLogEntry('ok', 'Mission complete. Final score: ' + score);
      addLogEntry('ok', 'Survivors: ' + survivors + ' | Eliminated: ' + eliminated);
      round++;
      if (roundEl) roundEl.textContent = round.toString().padStart(2,'0');
    }
  }

  function resetTimer() {
    stopTimer(false);
    timeRemaining = TOTAL_SECONDS;
    score         = 0;
    survivors     = 2847;
    eliminated    = 98;

    updateDisplay();
    if (scoreEl)     scoreEl.textContent = '0';
    if (survivorsEl) survivorsEl.textContent = survivors.toLocaleString();
    if (eliminatedEl) eliminatedEl.textContent = eliminated;

    document.body.classList.remove('timer-alert');
    timerHolo.classList.remove('alert');

    if (missionStatus) {
      missionStatus.className = 'timer-status-text';
      missionStatus.textContent = '◈ AWAITING SIGNAL — MISSION NOT STARTED';
    }
    if (timerStatusBadge) {
      timerStatusBadge.textContent = 'STANDBY';
      timerStatusBadge.style.color = '';
    }
    if (dangerAlert) dangerAlert.style.display = 'none';
    if (pauseBtn) { pauseBtn.textContent = '⏸ PAUSE'; pauseBtn.disabled = true; }

    addLogEntry('ok', 'Timer reset. Ready for next mission.');
  }

  /* ---- BIND CONTROLS ---- */
  if (startBtn) startBtn.addEventListener('click', startTimer);
  if (pauseBtn) pauseBtn.addEventListener('click', pauseTimer);
  if (resetBtn) resetBtn.addEventListener('click', resetTimer);

  /* ---- INIT ---- */
  document.addEventListener('DOMContentLoaded', () => {
    updateDisplay();
    initSectorMap();
    if (pauseBtn) pauseBtn.disabled = true;

    // Initial log entries
    addLogEntry('ok',   'Nexus Arena system online');
    addLogEntry('warn', 'Threat level MODERATE in Sector 7');
    addLogEntry('ok',   'Awaiting mission start command...');
  });

})();
