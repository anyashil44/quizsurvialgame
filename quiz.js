/* ============================================================
   quiz.js — Intelligence Test Terminal
   Handles: MCQ display, answer validation, scoring,
            result panel, neural scan animation, elapsed timer
   ============================================================ */

(function () {
  'use strict';

  /* ---- ONLY RUN ON QUIZ PAGE ---- */
  if (document.documentElement.dataset.page !== 'quiz') return;

  /* ---- QUIZ DATA ---- */
  const QUESTIONS = [
    {
      id: 1,
      text: 'You are stranded in a hostile zone with limited resources. You find: 2L water, rope, matches, a broken radio, and protein bars. What is your FIRST priority?',
      options: [
        { letter: 'A', text: 'Signal for rescue using fire from the matches' },
        { letter: 'B', text: 'Ration the protein bars for maximum calorie intake' },
        { letter: 'C', text: 'Secure shelter to reduce threat exposure and conserve energy' },
        { letter: 'D', text: 'Attempt to repair the broken radio immediately' },
      ],
      correct: 2, // index 0-based
      explanation: 'Shelter is the primary survival priority — it reduces exposure to threats and conserves energy far more than food or signaling.'
    },
    {
      id: 2,
      text: 'Your team\'s oxygen supply is at 18%. You can either: A) Retreat to the safe zone in 12 minutes, or B) Complete the mission objective in 8 minutes but the route is 35% more dangerous. What do you choose?',
      options: [
        { letter: 'A', text: 'Retreat immediately — survival takes absolute priority' },
        { letter: 'B', text: 'Complete the mission — the time gain outweighs the risk' },
        { letter: 'C', text: 'Split the team — half retreats, half completes the objective' },
        { letter: 'D', text: 'Wait and reassess — gather more data before deciding' },
      ],
      correct: 1, // B
      explanation: 'Tactical analysis: 8 minutes to complete vs 12 minutes to retreat with 18% oxygen. Completing the mission with adequate margin is the optimal high-stakes decision.'
    },
    {
      id: 3,
      text: 'The AI monitoring system flags you as a "behavioral anomaly". Which response demonstrates the highest cognitive intelligence?',
      options: [
        { letter: 'A', text: 'Ignore the flag — it is likely a system error' },
        { letter: 'B', text: 'Immediately change all behavioral patterns to appear normal' },
        { letter: 'C', text: 'Analyze what triggered the flag and systematically adjust only the flagged behavior' },
        { letter: 'D', text: 'Disable the monitoring system to remove the flag' },
      ],
      correct: 2, // C
      explanation: 'Elite thinkers analyze root causes and make targeted adjustments. Blanket changes or ignoring signals indicate lower cognitive precision.'
    }
  ];

  /* ---- STATE ---- */
  let currentQ     = 0;
  let score        = 0;
  let answered     = [];  // track answers
  let startTime    = null;
  let elapsedTimer = null;
  let quizStarted  = false;

  /* ---- DOM References ---- */
  const questionWrap  = document.getElementById('quizQuestionWrap');
  const resultPanel   = document.getElementById('quizResultPanel');
  const questionNum   = document.getElementById('questionNum');
  const progressFill  = document.getElementById('quizProgressFill');
  const elapsedEl     = document.getElementById('quizElapsed');
  const subjectId     = document.getElementById('subjectId');
  const scanBeam      = document.getElementById('scanBeam');
  const scanCanvas    = document.getElementById('scanCanvas');
  const scanBadge     = document.getElementById('scanBadge');
  const scanLabel     = document.getElementById('scanLabel');

  /* ---- NEURAL SCAN CANVAS ---- */
  let scanCtx, scanTick = 0;

  function initScanCanvas() {
    if (!scanCanvas) return;
    scanCtx = scanCanvas.getContext('2d');
    const W = scanCanvas.width  = 200;
    const H = scanCanvas.height = 80;

    function drawScan() {
      scanCtx.clearRect(0, 0, W, H);
      scanCtx.strokeStyle = 'rgba(0,194,255,0.7)';
      scanCtx.lineWidth = 1.5;
      scanCtx.beginPath();

      for (let x = 0; x <= W; x++) {
        const noise = (Math.random() - 0.5) * 3;
        const base  = H / 2;
        const spike = quizStarted
          ? Math.sin((x / W) * 10 * Math.PI + scanTick) * (H * 0.28) + noise
          : Math.sin((x / W) * 4 * Math.PI + scanTick) * (H * 0.06) + noise;
        const y = base + spike;
        x === 0 ? scanCtx.moveTo(x, y) : scanCtx.lineTo(x, y);
      }
      scanCtx.stroke();

      // Fill glow
      scanCtx.strokeStyle = 'rgba(0,194,255,0.15)';
      scanCtx.lineWidth = 4;
      scanCtx.stroke();

      scanTick += 0.08;
      requestAnimationFrame(drawScan);
    }
    drawScan();
  }

  /* ---- ELAPSED TIMER ---- */
  function startElapsed() {
    startTime = Date.now();
    elapsedTimer = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      const m = Math.floor(elapsed / 60).toString().padStart(2, '0');
      const s = (elapsed % 60).toString().padStart(2, '0');
      if (elapsedEl) elapsedEl.textContent = `${m}:${s}`;
    }, 1000);
  }

  /* ---- STEP INDICATORS ---- */
  function updateSteps() {
    for (let i = 0; i < QUESTIONS.length; i++) {
      const dot = document.querySelector(`.quiz-step-dot[data-index="${i}"]`);
      const line = document.querySelectorAll('.quiz-step-line')[i - 1];

      if (!dot) continue;

      dot.className = 'quiz-step-dot';

      if (i < currentQ) {
        dot.classList.add(answered[i] && answered[i].correct ? 'done' : 'wrong');
        if (line) line.classList.add('done');
      } else if (i === currentQ) {
        dot.classList.add('current');
      }
    }
  }

  /* ---- PROGRESS BAR ---- */
  function updateProgress() {
    const pct = ((currentQ) / QUESTIONS.length) * 100;
    if (progressFill) progressFill.style.width = pct + '%';
    if (questionNum) questionNum.textContent = ('0' + (currentQ + 1)).slice(-2);
  }

  /* ---- RENDER QUESTION ---- */
  function renderQuestion(index) {
    if (!questionWrap) return;

    const q = QUESTIONS[index];
    updateProgress();
    updateSteps();

    questionWrap.style.opacity = '0';
    questionWrap.style.transform = 'translateY(20px)';

    questionWrap.innerHTML = `
      <div class="quiz-q-eyebrow">QUESTION ${index + 1} OF ${QUESTIONS.length} — COGNITIVE ANALYSIS</div>
      <div class="quiz-question-text">${q.text}</div>
      <div class="quiz-options" id="optionsContainer">
        ${q.options.map((opt, i) => `
          <div class="quiz-option" data-index="${i}" role="button" tabindex="0">
            <div class="quiz-option-letter">${opt.letter}</div>
            <div class="quiz-option-text">${opt.text}</div>
          </div>
        `).join('')}
      </div>
      <div class="quiz-feedback" id="quizFeedback"></div>
      <button class="btn btn-primary btn-next-q" id="nextBtn" style="display:none">
        ${index < QUESTIONS.length - 1 ? 'NEXT QUESTION →' : 'VIEW RESULTS →'}
      </button>
    `;

    // Animate in
    requestAnimationFrame(() => {
      questionWrap.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
      questionWrap.style.opacity = '1';
      questionWrap.style.transform = 'translateY(0)';
    });

    // Bind option clicks
    const options = questionWrap.querySelectorAll('.quiz-option');
    options.forEach(opt => {
      opt.addEventListener('click', () => selectOption(parseInt(opt.dataset.index), options, q));
      opt.addEventListener('keypress', e => {
        if (e.key === 'Enter' || e.key === ' ') selectOption(parseInt(opt.dataset.index), options, q);
      });
    });

    // Bind next button
    const nextBtn = document.getElementById('nextBtn');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        if (currentQ < QUESTIONS.length - 1) {
          currentQ++;
          renderQuestion(currentQ);
        } else {
          showResults();
        }
      });
    }
  }

  /* ---- SELECT OPTION ---- */
  function selectOption(selectedIndex, optionEls, question) {
    // Already answered?
    if (answered[currentQ]) return;

    const isCorrect = selectedIndex === question.correct;
    const feedback  = document.getElementById('quizFeedback');
    const nextBtn   = document.getElementById('nextBtn');

    // Record answer
    answered[currentQ] = { selected: selectedIndex, correct: isCorrect };
    if (isCorrect) score++;

    // Style all options
    optionEls.forEach((el, i) => {
      el.classList.add('disabled');
      if (i === question.correct) el.classList.add('correct');
      else if (i === selectedIndex && !isCorrect) el.classList.add('incorrect');
    });

    // Feedback text
    if (feedback) {
      feedback.textContent = isCorrect
        ? '✓ CORRECT — ' + question.explanation
        : '✕ INCORRECT — ' + question.explanation;
      feedback.className = 'quiz-feedback ' + (isCorrect ? 'correct' : 'incorrect');
    }

    // Neural scan reaction
    if (scanBadge) scanBadge.textContent = isCorrect ? 'PASS' : 'FAIL';
    if (scanLabel) scanLabel.textContent  = isCorrect ? 'RESPONSE VALIDATED' : 'ANOMALY DETECTED';

    // Update step dots
    updateSteps();

    // Show next button
    if (nextBtn) {
      nextBtn.style.display = 'flex';
      setTimeout(() => {
        nextBtn.style.animation = 'questionFadeIn 0.4s ease both';
      }, 100);
    }
  }

  /* ---- SHOW RESULTS ---- */
  function showResults() {
    clearInterval(elapsedTimer);

    const elapsed = startTime ? Math.floor((Date.now() - startTime) / 1000) : 0;
    const m = Math.floor(elapsed / 60).toString().padStart(2, '0');
    const s = (elapsed % 60).toString().padStart(2, '0');

    // Determine classification
    let label, labelClass, desc, icon;
    if (score === 3) {
      label = 'ELITE SURVIVOR';
      labelClass = 'elite';
      icon = '★';
      desc = 'Perfect score. Your cognitive performance exceeds 99.7% of all participants. You have been flagged for Elite clearance by Nexus Command.';
    } else if (score >= 2) {
      label = 'TACTICAL THINKER';
      labelClass = 'tactical';
      icon = '◈';
      desc = 'Above-average performance. You demonstrate solid tactical reasoning. Continue training to reach Elite classification.';
    } else {
      label = 'ELIMINATED';
      labelClass = 'eliminated';
      icon = '✕';
      desc = 'Insufficient cognitive performance. You have been flagged for re-evaluation. Study the survival protocols and retry.';
    }

    // Save score
    localStorage.setItem('nexus-quiz-score', score.toString());

    // Hide question, show result
    if (questionWrap) questionWrap.style.display = 'none';
    if (resultPanel)  resultPanel.style.display  = 'block';

    // Update progress bar to 100%
    if (progressFill) progressFill.style.width = '100%';
    if (questionNum) questionNum.textContent = '03';

    // Update step dots
    currentQ = QUESTIONS.length - 1;
    updateSteps();
    // Mark last step
    const lastDot = document.querySelector(`.quiz-step-dot[data-index="${QUESTIONS.length - 1}"]`);
    if (lastDot && answered[QUESTIONS.length - 1]) {
      lastDot.className = 'quiz-step-dot ' + (answered[QUESTIONS.length - 1].correct ? 'done' : 'wrong');
    }

    resultPanel.innerHTML = `
      <div class="result-score-ring" style="border-color:${labelClass === 'elite' ? 'var(--neon-green)' : labelClass === 'tactical' ? 'var(--neon-blue)' : 'var(--alert-red)'}">
        <div class="result-score-num">${score}</div>
        <div class="result-score-denom">/ 3</div>
      </div>
      <div class="result-label ${labelClass}">${icon} ${label}</div>
      <div class="result-desc">${desc}</div>
      <div class="quiz-sys-item" style="margin-bottom:20px;text-align:center">
        <span class="hud-label">COMPLETION TIME: ${m}:${s} &nbsp;|&nbsp; ACCURACY: ${Math.round(score/3*100)}%</span>
      </div>
      <div class="result-actions">
        <a href="leaderboard.html" class="btn btn-primary">◈ VIEW RANKINGS</a>
        <a href="profile.html"     class="btn btn-secondary">◉ MY PROFILE</a>
        <button class="btn btn-ghost" id="retryBtn">↺ RETRY TEST</button>
      </div>
    `;

    // Retry button
    const retryBtn = document.getElementById('retryBtn');
    if (retryBtn) {
      retryBtn.addEventListener('click', () => {
        currentQ = 0;
        score    = 0;
        answered = [];
        startTime = null;

        if (questionWrap) questionWrap.style.display = 'block';
        if (resultPanel)  resultPanel.style.display  = 'none';
        if (scanBadge) scanBadge.textContent = 'ACTIVE';
        if (scanLabel) scanLabel.textContent = 'ANALYZING RESPONSE...';

        // Reset step dots
        document.querySelectorAll('.quiz-step-dot').forEach(dot => {
          dot.className = 'quiz-step-dot';
        });
        document.querySelectorAll('.quiz-step-line').forEach(l => l.classList.remove('done'));

        startElapsed();
        renderQuestion(0);
      });
    }
  }

  /* ---- INIT ---- */
  document.addEventListener('DOMContentLoaded', () => {
    initScanCanvas();

    // Generate subject ID
    if (subjectId) {
      const chars = 'ABCDEF0123456789';
      let id = 'NX-';
      for (let i = 0; i < 6; i++) id += chars[Math.floor(Math.random() * chars.length)];
      subjectId.textContent = id;
    }

    quizStarted = true;
    startElapsed();
    renderQuestion(0);
  });

})();
