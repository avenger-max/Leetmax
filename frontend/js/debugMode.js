// Debug Challenge Mode
const debugModePage = {
  async render() {
    if (!auth.requireAuth()) return;
    const container = document.getElementById('app');
    container.innerHTML = `
    <div class="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8 animate-fade-in">
      <span class="text-4xl block mb-2">🐛</span>
      <h1 class="text-2xl font-bold mb-1">Debug Challenges</h1>
      <p class="text-gray-400 text-sm mb-6">Find and fix the bugs in broken code!</p>
      <div id="debug-list">
        <div class="flex items-center justify-center py-12"><div class="spinner w-8 h-8 border-primary-500"></div></div>
      </div>
    </div>`;

    try {
      const problems = await api.get('/challenges/debug');
      document.getElementById('debug-list').innerHTML = problems.length === 0 ?
        '<p class="text-gray-500 text-center">No debug challenges available</p>' :
        `<div class="space-y-3">${problems.map(p => `
          <div class="card card-glow cursor-pointer hover:border-primary-500/30" onclick="debugModePage.openChallenge(${p.id})">
            <div class="flex items-center justify-between">
              <div><h3 class="font-semibold">🐛 ${p.title}</h3><span class="badge badge-${p.difficulty} mt-1">${p.difficulty}</span> <span class="text-xs text-gray-500 ml-1">+${p.points} XP</span></div>
              <span class="text-xl text-gray-600">→</span>
            </div>
          </div>
        `).join('')}</div>`;
    } catch (err) {
      document.getElementById('debug-list').innerHTML = `<p class="text-red-400">${err.message}</p>`;
    }
  },

  async openChallenge(id) {
    try {
      const problem = await api.get(`/challenges/debug/${id}`);
      const container = document.getElementById('app');
      container.innerHTML = `
      <div class="max-w-6xl mx-auto p-4 sm:p-6">
        <a href="#/debug" class="text-gray-400 hover:text-white text-sm mb-4 inline-block">← Back to Challenges</a>
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div class="space-y-4">
            <div class="card">
              <span class="badge badge-${problem.difficulty}">${problem.difficulty}</span>
              <h2 class="font-bold text-lg mt-2">🐛 ${problem.title}</h2>
              <div class="problem-description mt-3">${typeof marked !== 'undefined' ? marked.parse(problem.description) : problem.description}</div>
            </div>
            <div class="card">
              <h3 class="font-semibold text-sm mb-2 text-yellow-400">💡 Hint</h3>
              <p class="text-sm text-gray-400">${problem.bug_description || 'Look carefully at the code logic!'}</p>
            </div>
            ${problem.testCases && problem.testCases.length > 0 ? `
              <div class="card">
                <h3 class="font-semibold text-sm mb-2">Test Cases</h3>
                ${problem.testCases.map(tc => `
                  <div class="text-xs bg-black/20 p-2 rounded mb-2">
                    <div>Input: <code>${solvePage.escapeHtml(tc.input)}</code></div>
                    <div>Expected: <code class="text-green-400">${solvePage.escapeHtml(tc.expected_output)}</code></div>
                  </div>
                `).join('')}
              </div>
            ` : ''}
          </div>
          <div class="space-y-4">
            <div class="flex items-center gap-2">
              <select id="debug-lang" class="form-input py-1.5 text-sm w-36" onchange="debugModePage.changeLang(this.value, ${id})">
                <option value="python">🐍 Python</option><option value="javascript">🟨 JavaScript</option>
                <option value="java">☕ Java</option><option value="cpp">⚡ C++</option>
              </select>
              <button onclick="debugModePage.submitFix(${id})" id="debug-submit-btn" class="btn-primary text-sm ml-auto">🔧 Submit Fix</button>
            </div>
            <div id="debug-editor" style="height:400px" class="rounded-xl overflow-hidden border border-white/5"></div>
            <div id="debug-result"></div>
          </div>
        </div>
      </div>`;

      this._currentProblem = problem;
      await editorModule.createEditor('debug-editor', {
        value: problem.starter_code_python || '',
        language: 'python',
        minimap: false
      });
    } catch (err) {
      alert('Error: ' + err.message);
    }
  },

  changeLang(lang, id) {
    const p = this._currentProblem;
    const codeMap = { python: p.starter_code_python, javascript: p.starter_code_js, java: p.starter_code_java, cpp: p.starter_code_cpp };
    editorModule.setLanguage('debug-editor', lang);
    editorModule.setValue('debug-editor', codeMap[lang] || '');
  },

  async submitFix(problemId) {
    const btn = document.getElementById('debug-submit-btn');
    btn.innerHTML = '<span class="spinner inline-block"></span>';
    btn.disabled = true;

    try {
      const code = editorModule.getValue('debug-editor');
      const lang = document.getElementById('debug-lang').value;
      const result = await api.post('/submissions/submit', { code, language: lang, problem_id: problemId });
      
      const isFixed = result.status === 'accepted';
      document.getElementById('debug-result').innerHTML = `
        <div class="card text-center p-6 ${isFixed ? 'bg-green-900/20 border-green-500/30' : 'bg-red-900/20 border-red-500/30'}">
          <span class="text-4xl block mb-2">${isFixed ? '🎉' : '🐛'}</span>
          <p class="text-xl font-bold ${isFixed ? 'text-green-400' : 'text-red-400'}">${isFixed ? 'Bug Fixed!' : 'Still Buggy'}</p>
          <p class="text-gray-400 text-sm mt-1">${result.test_cases_passed}/${result.total_test_cases} tests passing</p>
          ${result.xp_awarded ? `<p class="text-yellow-400 mt-1">⭐ +${result.xp_awarded} XP</p>` : ''}
        </div>`;
      
      if (result.new_achievements?.length) result.new_achievements.forEach((a,i) => setTimeout(() => app.showAchievement(a), i*2000));
      auth.loadProfile();
    } catch (err) {
      document.getElementById('debug-result').innerHTML = `<p class="text-red-400">${err.message}</p>`;
    } finally {
      btn.innerHTML = '🔧 Submit Fix';
      btn.disabled = false;
    }
  }
};
