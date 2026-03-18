// Arena Page - Multiplayer Coding Battle
const arenaPage = {
  matchId: null,
  pollInterval: null,

  async render() {
    if (!auth.requireAuth()) return;
    const container = document.getElementById('app');
    container.innerHTML = `
    <div class="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8 animate-fade-in">
      <div class="text-center py-12">
        <span class="text-6xl block mb-4 animate-float">⚔️</span>
        <h1 class="text-3xl font-bold mb-2">Multiplayer Arena</h1>
        <p class="text-gray-400 mb-8 max-w-md mx-auto">Battle another coder in real-time! Both players get the same problem — fastest correct solution wins +100 XP.</p>
        
        <div id="arena-status" class="mb-8">
          <button onclick="arenaPage.joinMatch()" class="btn-primary text-lg px-8 py-3">⚔️ Find Opponent</button>
        </div>

        <div class="grid grid-cols-3 gap-6 max-w-lg mx-auto text-sm text-gray-400">
          <div class="text-center"><span class="text-2xl block mb-1">🎯</span>Same Problem</div>
          <div class="text-center"><span class="text-2xl block mb-1">⏱️</span>Timed Match</div>
          <div class="text-center"><span class="text-2xl block mb-1">🏆</span>+100 XP to Win</div>
        </div>
      </div>

      <div id="arena-match" class="hidden"></div>
    </div>`;
  },

  async joinMatch() {
    const statusEl = document.getElementById('arena-status');
    statusEl.innerHTML = `<div class="flex items-center justify-center gap-3"><div class="spinner w-6 h-6 border-primary-500"></div><span class="text-gray-400">Searching for opponent...</span></div>
      <button onclick="arenaPage.leaveMatch()" class="btn-secondary text-sm mt-4">Cancel</button>`;

    try {
      const data = await api.post('/arena/join');
      
      if (data.status === 'matched') {
        this.showMatch(data.match);
      } else {
        this.matchId = data.match_id;
        this.pollForMatch();
      }
    } catch (err) {
      statusEl.innerHTML = `<p class="text-red-400 mb-4">${err.message}</p>
        <button onclick="arenaPage.joinMatch()" class="btn-primary">Try Again</button>`;
    }
  },

  pollForMatch() {
    this.pollInterval = setInterval(async () => {
      try {
        const match = await api.get(`/arena/status/${this.matchId}`);
        if (match.status === 'active') {
          clearInterval(this.pollInterval);
          this.showMatch(match);
        }
      } catch (err) {
        clearInterval(this.pollInterval);
      }
    }, 3000);
  },

  showMatch(match) {
    document.getElementById('arena-status').classList.add('hidden');
    const matchEl = document.getElementById('arena-match');
    matchEl.classList.remove('hidden');
    matchEl.innerHTML = `
    <div class="space-y-4 animate-fade-in">
      <div class="flex items-center justify-between p-4 card bg-gradient-to-r from-blue-900/20 to-red-900/20">
        <div class="text-center">
          <div class="w-12 h-12 rounded-full bg-blue-500/20 flex items-center justify-center text-xl mx-auto">${match.player1_name[0].toUpperCase()}</div>
          <p class="font-semibold mt-1 text-sm text-blue-400">${match.player1_name}</p>
        </div>
        <span class="text-2xl font-black text-gray-600">VS</span>
        <div class="text-center">
          <div class="w-12 h-12 rounded-full bg-red-500/20 flex items-center justify-center text-xl mx-auto">${match.player2_name[0].toUpperCase()}</div>
          <p class="font-semibold mt-1 text-sm text-red-400">${match.player2_name}</p>
        </div>
      </div>

      <div class="card">
        <span class="badge badge-${match.difficulty}">${match.difficulty}</span>
        <h3 class="font-bold text-lg mt-2">${match.problem_title}</h3>
        <div class="problem-description mt-3">${typeof marked !== 'undefined' ? marked.parse(match.description || '') : match.description}</div>
      </div>

      <div class="flex items-center gap-2">
        <select id="arena-lang" class="form-input py-1.5 text-sm w-36" onchange="arenaPage.changeLang(this.value)">
          <option value="python">🐍 Python</option><option value="javascript">🟨 JavaScript</option>
          <option value="java">☕ Java</option><option value="cpp">⚡ C++</option>
        </select>
        <button onclick="arenaPage.submitSolution(${match.id})" id="arena-submit-btn" class="btn-primary text-sm ml-auto">🚀 Submit Solution</button>
      </div>
      <div id="arena-editor" style="height:400px" class="rounded-xl overflow-hidden border border-white/5"></div>
      <div id="arena-result"></div>
    </div>`;

    editorModule.createEditor('arena-editor', {
      value: match.starter_code_python || '# Solve the problem\n',
      language: 'python',
      minimap: false
    });
  },

  changeLang(lang) {
    editorModule.setLanguage('arena-editor', lang);
  },

  async submitSolution(matchId) {
    const btn = document.getElementById('arena-submit-btn');
    btn.innerHTML = '<span class="spinner inline-block"></span> Submitting...';
    btn.disabled = true;

    try {
      const code = editorModule.getValue('arena-editor');
      const lang = document.getElementById('arena-lang').value;
      
      // First submit code normally
      const match = await api.get(`/arena/status/${matchId}`);
      const submitResult = await api.post('/submissions/submit', {
        code, language: lang, problem_id: match.problem_id
      });

      // Then submit to arena
      const arenaResult = await api.post('/arena/submit', {
        match_id: matchId, submission_id: submitResult.submission_id
      });

      const resultEl = document.getElementById('arena-result');
      if (arenaResult.status === 'completed') {
        const won = arenaResult.winner_id === auth.user.id;
        resultEl.innerHTML = `
          <div class="card text-center p-8 ${won ? 'bg-green-900/20 border-green-500/30' : 'bg-red-900/20 border-red-500/30'}">
            <span class="text-5xl block mb-3">${won ? '🏆' : '😔'}</span>
            <p class="text-2xl font-bold ${won ? 'text-green-400' : 'text-red-400'}">${won ? 'You Won!' : 'You Lost'}</p>
            ${won ? '<p class="text-yellow-400 mt-2">+100 XP earned!</p>' : '<p class="text-gray-400 mt-2">Better luck next time!</p>'}
            <button onclick="arenaPage.render()" class="btn-primary mt-4">Play Again</button>
          </div>`;
      } else {
        resultEl.innerHTML = `
          <div class="card text-center p-6 bg-yellow-900/10 border-yellow-500/20">
            <p class="text-yellow-400 font-semibold">⏳ Waiting for opponent to submit...</p>
            <p class="text-sm text-gray-400 mt-1">Your code: ${submitResult.status.replace(/_/g, ' ')}</p>
          </div>`;
      }
    } catch (err) {
      document.getElementById('arena-result').innerHTML = `<p class="text-red-400">${err.message}</p>`;
    } finally {
      btn.innerHTML = '🚀 Submit Solution';
      btn.disabled = false;
    }
  },

  async leaveMatch() {
    clearInterval(this.pollInterval);
    try { await api.post('/arena/leave'); } catch(err) {}
    this.render();
  }
};
