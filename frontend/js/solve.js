// Problem Solve Page
const solvePage = {
  currentProblem: null,
  currentLanguage: 'python',
  isRunning: false,
  isSubmitting: false,

  async render(problemId) {
    if (!auth.requireAuth()) return;
    const container = document.getElementById('app');
    container.innerHTML = `<div class="flex items-center justify-center h-[calc(100vh-4rem)]"><div class="spinner w-8 h-8 border-primary-500"></div></div>`;

    try {
      this.currentProblem = await api.get(`/problems/${problemId}`);
      container.innerHTML = this.renderSolvePage(this.currentProblem);
      this.initEditor();
    } catch (err) {
      container.innerHTML = `<div class="flex items-center justify-center h-[calc(100vh-4rem)]"><p class="text-red-400">Error: ${err.message}</p></div>`;
    }
  },

  renderSolvePage(p) {
    return `
    <div class="split-pane">
      <!-- Left: Problem Description -->
      <div class="split-left p-6 overflow-y-auto">
        <div class="flex items-center gap-3 mb-4">
          <a href="#/problems" class="text-gray-400 hover:text-white transition-colors">← Back</a>
          <span class="badge badge-${p.difficulty}">${p.difficulty}</span>
          <span class="text-xs text-gray-500">+${p.points} XP</span>
        </div>
        <h1 class="text-xl font-bold mb-4">${p.title}</h1>
        <div class="problem-description">${typeof marked !== 'undefined' ? marked.parse(p.description) : p.description}</div>
        
        ${p.testCases && p.testCases.length > 0 ? `
          <div class="mt-6">
            <h3 class="font-semibold mb-3 text-sm text-gray-300">Sample Test Cases</h3>
            ${p.testCases.map((tc, i) => `
              <div class="bg-surface-100 rounded-lg p-3 mb-2 text-sm">
                <div class="mb-1"><span class="text-gray-500">Input:</span><pre class="mt-1 text-gray-300 bg-black/20 p-2 rounded">${this.escapeHtml(tc.input)}</pre></div>
                <div><span class="text-gray-500">Output:</span><pre class="mt-1 text-green-400 bg-black/20 p-2 rounded">${this.escapeHtml(tc.expected_output)}</pre></div>
              </div>
            `).join('')}
          </div>
        ` : ''}
        <p class="text-xs text-gray-500 mt-3">Total test cases: ${p.totalTestCases}</p>
      </div>

      <!-- Right: Editor & Console -->
      <div class="split-right">
        <!-- Toolbar -->
        <div class="flex items-center justify-between px-4 py-2 border-b border-white/5 bg-surface-100">
          <div class="flex items-center gap-2">
            <select id="language-select" class="form-input py-1.5 px-3 text-sm w-36" onchange="solvePage.changeLanguage(this.value)">
              <option value="python">🐍 Python</option>
              <option value="javascript">🟨 JavaScript</option>
              <option value="java">☕ Java</option>
              <option value="cpp">⚡ C++</option>
            </select>
          </div>
          <div class="flex items-center gap-2">
            <button onclick="solvePage.runCode()" id="run-btn" class="btn-secondary text-sm flex items-center gap-1.5">
              ▶️ Run
            </button>
            <button onclick="solvePage.submitCode()" id="submit-btn" class="btn-primary text-sm flex items-center gap-1.5">
              🚀 Submit
            </button>
          </div>
        </div>

        <!-- Editor -->
        <div id="solve-editor-container" class="flex-1 min-h-0" style="height: 55%"></div>

        <!-- Console -->
        <div class="border-t border-white/5" style="height: 30%">
          <div class="flex items-center gap-2 px-4 py-2 bg-surface-100 border-b border-white/5">
            <div class="tab-bar">
              <button class="tab-btn active" onclick="solvePage.showTab('output', this)">Output</button>
              <button class="tab-btn" onclick="solvePage.showTab('results', this)">Test Results</button>
              <button class="tab-btn" onclick="solvePage.showTab('analysis', this)">Analysis</button>
            </div>
          </div>
          <div id="console-content" class="p-4 overflow-y-auto" style="height: calc(100% - 40px)">
            <div id="tab-output" class="console-output">Click "Run" to execute your code or "Submit" to evaluate against test cases.</div>
            <div id="tab-results" class="hidden"></div>
            <div id="tab-analysis" class="hidden"></div>
          </div>
        </div>
      </div>
    </div>`;
  },

  async initEditor() {
    const p = this.currentProblem;
    const starterCode = p.starter_code_python || '# Write your solution here\n';
    await editorModule.createEditor('solve-editor-container', {
      value: starterCode,
      language: 'python',
      minimap: false
    });
  },

  changeLanguage(lang) {
    this.currentLanguage = lang;
    const p = this.currentProblem;
    const codeMap = {
      'python': p.starter_code_python,
      'javascript': p.starter_code_js,
      'java': p.starter_code_java,
      'cpp': p.starter_code_cpp
    };
    editorModule.setLanguage('solve-editor-container', lang);
    editorModule.setValue('solve-editor-container', codeMap[lang] || '');
  },

  showTab(tab, btn) {
    document.querySelectorAll('#console-content > div').forEach(d => d.classList.add('hidden'));
    document.getElementById(`tab-${tab}`).classList.remove('hidden');
    if (btn) {
      btn.parentElement.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    }
  },

  async runCode() {
    if (this.isRunning) return;
    this.isRunning = true;
    const runBtn = document.getElementById('run-btn');
    runBtn.innerHTML = '<span class="spinner inline-block"></span> Running...';
    runBtn.disabled = true;

    const code = editorModule.getValue('solve-editor-container');
    const stdin = this.currentProblem.testCases?.[0]?.input || '';

    try {
      const result = await api.post('/submissions/run', { code, language: this.currentLanguage, stdin });
      const outputEl = document.getElementById('tab-output');
      let html = '';
      if (result.stderr || result.compile_output) {
        html = `<span class="error">${this.escapeHtml(result.compile_output || result.stderr)}</span>`;
      } else {
        html = `<span class="success">${this.escapeHtml(result.stdout || '(no output)')}</span>`;
      }
      html += `\n\n<span class="text-gray-500">Status: ${result.status} | Time: ${result.time}s | Memory: ${result.memory}KB</span>`;
      outputEl.innerHTML = html;
      this.showTab('output');
    } catch (err) {
      document.getElementById('tab-output').innerHTML = `<span class="error">Error: ${err.message}</span>`;
    } finally {
      this.isRunning = false;
      runBtn.innerHTML = '▶️ Run';
      runBtn.disabled = false;
    }
  },

  async submitCode() {
    if (this.isSubmitting) return;
    this.isSubmitting = true;
    const submitBtn = document.getElementById('submit-btn');
    submitBtn.innerHTML = '<span class="spinner inline-block"></span> Evaluating...';
    submitBtn.disabled = true;

    const code = editorModule.getValue('solve-editor-container');

    try {
      const result = await api.post('/submissions/submit', {
        code,
        language: this.currentLanguage,
        problem_id: this.currentProblem.id
      });

      // Show test results
      const resultsEl = document.getElementById('tab-results');
      const isAccepted = result.status === 'accepted';
      resultsEl.innerHTML = `
        <div class="mb-4 p-4 rounded-xl ${isAccepted ? 'bg-green-500/10 border border-green-500/20' : 'bg-red-500/10 border border-red-500/20'}">
          <div class="flex items-center gap-2">
            <span class="text-2xl">${isAccepted ? '🎉' : '❌'}</span>
            <div>
              <p class="font-bold text-lg ${isAccepted ? 'text-green-400' : 'text-red-400'}">${isAccepted ? 'Accepted!' : result.status.replace(/_/g, ' ').toUpperCase()}</p>
              <p class="text-sm text-gray-400">${result.test_cases_passed}/${result.total_test_cases} test cases passed</p>
            </div>
          </div>
          ${result.xp_awarded > 0 ? `<p class="text-yellow-400 text-sm mt-2">⭐ +${result.xp_awarded} XP earned!</p>` : ''}
        </div>
        <div class="space-y-2">
          ${result.results.map((r, i) => `
            <div class="test-result ${r.passed ? 'passed' : 'failed'}">
              <div class="flex items-center justify-between text-sm">
                <span class="font-medium">${r.passed ? '✅' : '❌'} Test Case ${i+1} ${r.is_hidden ? '(Hidden)' : ''}</span>
                <span class="text-gray-500">${r.runtime || '-'}s</span>
              </div>
              ${!r.is_hidden ? `
                <div class="mt-2 text-xs space-y-1">
                  <p class="text-gray-500">Input: <code class="bg-black/20 px-1.5 py-0.5 rounded">${this.escapeHtml(r.input)}</code></p>
                  <p class="text-gray-500">Expected: <code class="bg-black/20 px-1.5 py-0.5 rounded">${this.escapeHtml(r.expected)}</code></p>
                  <p class="${r.passed ? 'text-green-400' : 'text-red-400'}">Output: <code class="bg-black/20 px-1.5 py-0.5 rounded">${this.escapeHtml(r.actual)}</code></p>
                  ${r.error ? `<p class="text-red-400">Error: ${this.escapeHtml(r.error)}</p>` : ''}
                </div>
              ` : ''}
            </div>
          `).join('')}
        </div>`;
      
      // Show analysis
      const analysisEl = document.getElementById('tab-analysis');
      analysisEl.innerHTML = `
        <div class="space-y-4">
          <div class="grid grid-cols-3 gap-4">
            <div class="text-center p-4 rounded-xl bg-white/5">
              <div class="text-2xl font-bold ${result.correctness >= 80 ? 'text-green-400' : result.correctness >= 50 ? 'text-yellow-400' : 'text-red-400'}">${result.correctness}%</div>
              <p class="text-xs text-gray-400 mt-1">Correctness</p>
            </div>
            <div class="text-center p-4 rounded-xl bg-white/5">
              <div class="text-2xl font-bold ${result.efficiency >= 80 ? 'text-green-400' : result.efficiency >= 50 ? 'text-yellow-400' : 'text-red-400'}">${result.efficiency}%</div>
              <p class="text-xs text-gray-400 mt-1">Efficiency</p>
            </div>
            <div class="text-center p-4 rounded-xl bg-white/5">
              <div class="text-2xl font-bold ${result.readability >= 80 ? 'text-green-400' : result.readability >= 50 ? 'text-yellow-400' : 'text-red-400'}">${result.readability}%</div>
              <p class="text-xs text-gray-400 mt-1">Readability</p>
            </div>
          </div>
          <div class="p-4 rounded-xl bg-white/5">
            <div class="grid grid-cols-3 gap-4 text-sm">
              <div><span class="text-gray-400">Complexity:</span> <span class="font-mono text-primary-400">${result.time_complexity}</span></div>
              <div><span class="text-gray-400">Runtime:</span> <span class="font-mono">${result.runtime_ms}ms</span></div>
              <div><span class="text-gray-400">Memory:</span> <span class="font-mono">${Math.round(result.memory_kb / 1024 * 10) / 10}MB</span></div>
            </div>
          </div>
          <div class="text-center p-4 rounded-xl bg-gradient-to-r from-primary-500/10 to-accent-500/10 border border-primary-500/20">
            <p class="text-sm text-gray-400">Overall Score</p>
            <p class="text-4xl font-black bg-gradient-to-r from-primary-400 to-accent-500 bg-clip-text text-transparent">${result.score}</p>
          </div>
        </div>`;
      
      this.showTab('results');

      // Show achievements
      if (result.new_achievements && result.new_achievements.length > 0) {
        result.new_achievements.forEach((a, i) => {
          setTimeout(() => app.showAchievement(a), i * 2000);
        });
      }

      // Show level up
      if (result.leveled_up) {
        app.showLevelUp();
      }

      // Refresh profile
      auth.loadProfile();

    } catch (err) {
      document.getElementById('tab-output').innerHTML = `<span class="error">Submission Error: ${err.message}</span>`;
      this.showTab('output');
    } finally {
      this.isSubmitting = false;
      submitBtn.innerHTML = '🚀 Submit';
      submitBtn.disabled = false;
    }
  },

  escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
};
