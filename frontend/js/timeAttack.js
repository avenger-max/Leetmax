// Time Attack Mode
const timeAttackPage = {
  timerInterval: null,
  timeLeft: 0,
  startTime: 0,

  async render() {
    if (!auth.requireAuth()) return;
    const container = document.getElementById('app');
    container.innerHTML = `
    <div class="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8 animate-fade-in">
      <div class="text-center py-12" id="ta-start">
        <span class="text-6xl block mb-4 animate-float">⏱️</span>
        <h1 class="text-3xl font-bold mb-2">Time Attack Mode</h1>
        <p class="text-gray-400 mb-8">Solve a random problem before time runs out! Faster = more XP.</p>
        <div class="flex gap-3 justify-center flex-wrap">
          <button onclick="timeAttackPage.start('easy')" class="btn-secondary text-sm px-6 py-3">🟢 Easy (3 min)</button>
          <button onclick="timeAttackPage.start('medium')" class="btn-secondary text-sm px-6 py-3">🟡 Medium (5 min)</button>
          <button onclick="timeAttackPage.start('hard')" class="btn-secondary text-sm px-6 py-3">🔴 Hard (8 min)</button>
        </div>
      </div>
      <div id="ta-game" class="hidden"></div>
    </div>`;
  },

  async start(difficulty) {
    try {
      const challenge = await api.get(`/challenges/time-attack?difficulty=${difficulty}`);
      const problem = await api.get(`/problems/${challenge.id}`);
      this.timeLeft = challenge.time_limit_seconds;
      this.startTime = Date.now();

      document.getElementById('ta-start').classList.add('hidden');
      const gameEl = document.getElementById('ta-game');
      gameEl.classList.remove('hidden');
      gameEl.innerHTML = `
        <div class="space-y-4 animate-fade-in">
          <div class="flex items-center justify-between">
            <div>
              <span class="badge badge-${problem.difficulty}">${problem.difficulty}</span>
              <span class="text-sm text-gray-400 ml-2">+${problem.points} XP (with time bonus!)</span>
            </div>
            <div class="text-right">
              <p id="ta-timer" class="timer text-green-400">${this.formatTime(this.timeLeft)}</p>
              <p class="text-xs text-gray-500">Time Remaining</p>
            </div>
          </div>

          <div class="card max-h-48 overflow-y-auto">
            <h3 class="font-bold mb-2">${problem.title}</h3>
            <div class="problem-description text-sm">${typeof marked !== 'undefined' ? marked.parse(problem.description) : problem.description}</div>
          </div>

          <div class="flex items-center gap-2">
            <select id="ta-lang" class="form-input py-1.5 text-sm w-36" onchange="timeAttackPage.changeLang(this.value)">
              <option value="python">🐍 Python</option><option value="javascript">🟨 JavaScript</option>
              <option value="java">☕ Java</option><option value="cpp">⚡ C++</option>
            </select>
            <button onclick="timeAttackPage.submit(${problem.id})" id="ta-submit-btn" class="btn-primary text-sm ml-auto">🚀 Submit</button>
          </div>
          <div id="ta-editor" style="height:350px" class="rounded-xl overflow-hidden border border-white/5"></div>
          <div id="ta-result"></div>
        </div>`;

      await editorModule.createEditor('ta-editor', {
        value: problem.starter_code_python || '# Solve fast!\n',
        language: 'python',
        minimap: false
      });

      this.startTimer();
    } catch (err) {
      alert('Error: ' + err.message);
    }
  },

  startTimer() {
    clearInterval(this.timerInterval);
    this.timerInterval = setInterval(() => {
      this.timeLeft--;
      const timerEl = document.getElementById('ta-timer');
      if (!timerEl) { clearInterval(this.timerInterval); return; }
      
      timerEl.textContent = this.formatTime(this.timeLeft);
      
      if (this.timeLeft <= 30) timerEl.className = 'timer danger';
      else if (this.timeLeft <= 60) timerEl.className = 'timer warning';
      
      if (this.timeLeft <= 0) {
        clearInterval(this.timerInterval);
        timerEl.textContent = '⏰ TIME UP!';
        document.getElementById('ta-submit-btn').disabled = true;
        document.getElementById('ta-result').innerHTML = `
          <div class="card text-center p-6 bg-red-900/20 border-red-500/30">
            <span class="text-4xl block mb-2">⏰</span>
            <p class="text-xl font-bold text-red-400">Time's Up!</p>
            <button onclick="timeAttackPage.render()" class="btn-secondary mt-3">Try Again</button>
          </div>`;
      }
    }, 1000);
  },

  changeLang(lang) {
    editorModule.setLanguage('ta-editor', lang);
  },

  async submit(problemId) {
    if (this.timeLeft <= 0) return;
    clearInterval(this.timerInterval);

    const btn = document.getElementById('ta-submit-btn');
    btn.innerHTML = '<span class="spinner inline-block"></span>';
    btn.disabled = true;

    const timeTaken = Math.round((Date.now() - this.startTime) / 1000);
    const code = editorModule.getValue('ta-editor');
    const lang = document.getElementById('ta-lang').value;

    try {
      const result = await api.post('/submissions/submit', {
        code, language: lang, problem_id: problemId,
        is_time_attack: true, time_taken_seconds: timeTaken
      });

      const isAccepted = result.status === 'accepted';
      document.getElementById('ta-result').innerHTML = `
        <div class="card text-center p-8 ${isAccepted ? 'bg-green-900/20 border-green-500/30' : 'bg-red-900/20 border-red-500/30'}">
          <span class="text-5xl block mb-3">${isAccepted ? '🎉' : '❌'}</span>
          <p class="text-2xl font-bold ${isAccepted ? 'text-green-400' : 'text-red-400'}">${isAccepted ? 'Solved!' : result.status.replace(/_/g,' ').toUpperCase()}</p>
          <p class="text-gray-400 mt-2">Time: ${timeTaken}s | ${result.test_cases_passed}/${result.total_test_cases} passed</p>
          ${result.xp_awarded ? `<p class="text-yellow-400 mt-1">⭐ +${result.xp_awarded} XP (includes time bonus!)</p>` : ''}
          <button onclick="timeAttackPage.render()" class="btn-primary mt-4">Play Again</button>
        </div>`;

      if (result.new_achievements?.length) result.new_achievements.forEach((a,i) => setTimeout(() => app.showAchievement(a), i*2000));
      if (result.leveled_up) app.showLevelUp();
      auth.loadProfile();
    } catch (err) {
      document.getElementById('ta-result').innerHTML = `<p class="text-red-400">${err.message}</p>`;
    }
  },

  formatTime(s) {
    return `${Math.floor(s/60).toString().padStart(2,'0')}:${(s%60).toString().padStart(2,'0')}`;
  }
};
