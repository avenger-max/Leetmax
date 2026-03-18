// Problems List Page
const problemsPage = {
  currentFilter: { difficulty: '', category: '', search: '' },

  async render() {
    const container = document.getElementById('app');
    container.innerHTML = `
    <div class="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 animate-fade-in">
      <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 class="text-2xl font-bold">📝 Problems</h1>
          <p class="text-gray-400 text-sm mt-1">Choose a problem and start coding</p>
        </div>
        <div class="flex gap-2">
          <button onclick="problemsPage.showCreateModal()" class="btn-secondary text-sm">+ Create Problem</button>
        </div>
      </div>

      <!-- Filters -->
      <div class="flex flex-wrap gap-3 mb-6">
        <div class="flex gap-1 p-1 bg-surface-50 rounded-lg">
          <button class="tab-btn active" data-difficulty="" onclick="problemsPage.filterDifficulty(this, '')">All</button>
          <button class="tab-btn" data-difficulty="easy" onclick="problemsPage.filterDifficulty(this, 'easy')">🟢 Easy</button>
          <button class="tab-btn" data-difficulty="medium" onclick="problemsPage.filterDifficulty(this, 'medium')">🟡 Medium</button>
          <button class="tab-btn" data-difficulty="hard" onclick="problemsPage.filterDifficulty(this, 'hard')">🔴 Hard</button>
        </div>
        <input type="text" class="form-input max-w-xs text-sm" placeholder="🔍 Search problems..." oninput="problemsPage.search(this.value)">
      </div>

      <!-- Categories -->
      <div id="categories-row" class="flex gap-3 overflow-x-auto pb-3 mb-6"></div>

      <!-- Problems List -->
      <div id="problems-list" class="space-y-2">
        <div class="flex items-center justify-center py-12"><div class="spinner w-8 h-8 border-primary-500"></div></div>
      </div>
    </div>

    <!-- Create Problem Modal -->
    <div id="create-problem-modal" class="fixed inset-0 z-[100] hidden">
      <div class="absolute inset-0 bg-black/60 backdrop-blur-sm" onclick="document.getElementById('create-problem-modal').classList.add('hidden')"></div>
      <div class="absolute inset-0 flex items-center justify-center p-4 overflow-y-auto">
        <div class="bg-surface-50 rounded-2xl border border-white/10 shadow-2xl w-full max-w-2xl animate-modal-in p-6 my-8">
          <h3 class="text-xl font-bold mb-4">📝 Create a Problem</h3>
          <form id="create-problem-form" class="space-y-4" onsubmit="event.preventDefault(); problemsPage.createProblem();">
            <input type="text" class="form-input" placeholder="Problem Title" id="cp-title" required>
            <textarea class="form-input h-32" placeholder="Problem Description (Markdown supported)" id="cp-description" required></textarea>
            <div class="grid grid-cols-2 gap-4">
              <select class="form-input" id="cp-difficulty"><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select>
              <input type="number" class="form-input" placeholder="Points" id="cp-points" value="10">
            </div>
            <textarea class="form-input h-20" placeholder="Test case 1 input" id="cp-tc1-input"></textarea>
            <input type="text" class="form-input" placeholder="Test case 1 expected output" id="cp-tc1-output">
            <button type="submit" class="btn-primary w-full">Create Problem</button>
          </form>
        </div>
      </div>
    </div>`;

    this.loadCategories();
    this.loadProblems();
  },

  async loadCategories() {
    try {
      const categories = await api.get('/problems/categories');
      document.getElementById('categories-row').innerHTML = `
        <button onclick="problemsPage.filterCategory('')" class="flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium bg-primary-500/15 text-primary-400 border border-primary-500/20 hover:bg-primary-500/25 transition-all whitespace-nowrap">
          All Categories
        </button>
        ${categories.map(c => `
          <button onclick="problemsPage.filterCategory('${c.slug}')" 
            class="flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/10 transition-all whitespace-nowrap"
            style="--cat-color: ${c.color}">
            ${c.icon} ${c.name} <span class="text-gray-500 ml-1">(${c.problem_count})</span>
          </button>
        `).join('')}`;
    } catch (err) {
      console.error('Failed to load categories:', err);
    }
  },

  async loadProblems() {
    try {
      const params = new URLSearchParams();
      if (this.currentFilter.difficulty) params.set('difficulty', this.currentFilter.difficulty);
      if (this.currentFilter.category) params.set('category', this.currentFilter.category);
      if (this.currentFilter.search) params.set('search', this.currentFilter.search);
      
      const data = await api.get(`/problems?${params}`);
      
      document.getElementById('problems-list').innerHTML = data.problems.length === 0 ?
        '<div class="text-center py-12 text-gray-500">No problems found</div>' :
        data.problems.map((p, i) => `
          <a href="#/solve/${p.id}" class="block card hover:border-primary-500/30 cursor-pointer animate-fade-in-up" style="animation-delay:${i*0.03}s">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-4">
                <span class="text-lg w-8 text-center font-mono text-gray-500">${p.id}</span>
                <div>
                  <div class="flex items-center gap-2">
                    <h3 class="font-semibold">${p.title}</h3>
                    ${p.user_status === 'solved' ? '<span class="text-green-400 text-sm">✅</span>' : p.user_status === 'attempted' ? '<span class="text-yellow-400 text-sm">🔄</span>' : ''}
                  </div>
                  <div class="flex items-center gap-3 mt-1">
                    <span class="badge badge-${p.difficulty}">${p.difficulty}</span>
                    ${p.category_name ? `<span class="text-xs text-gray-500">${p.category_icon} ${p.category_name}</span>` : ''}
                    <span class="text-xs text-gray-500">+${p.points} XP</span>
                  </div>
                </div>
              </div>
              <span class="text-gray-600 text-xl">→</span>
            </div>
          </a>
        `).join('');
    } catch (err) {
      document.getElementById('problems-list').innerHTML = `<div class="text-center py-12 text-red-400">${err.message}</div>`;
    }
  },

  filterDifficulty(btn, difficulty) {
    document.querySelectorAll('[data-difficulty]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    this.currentFilter.difficulty = difficulty;
    this.loadProblems();
  },

  filterCategory(category) {
    this.currentFilter.category = category;
    this.loadProblems();
  },

  search(value) {
    clearTimeout(this._searchTimeout);
    this._searchTimeout = setTimeout(() => {
      this.currentFilter.search = value;
      this.loadProblems();
    }, 300);
  },

  showCreateModal() {
    if (!auth.requireAuth()) return;
    document.getElementById('create-problem-modal').classList.remove('hidden');
  },

  async createProblem() {
    try {
      const data = {
        title: document.getElementById('cp-title').value,
        description: document.getElementById('cp-description').value,
        difficulty: document.getElementById('cp-difficulty').value,
        points: parseInt(document.getElementById('cp-points').value) || 10,
        test_cases: []
      };
      
      const tcInput = document.getElementById('cp-tc1-input').value;
      const tcOutput = document.getElementById('cp-tc1-output').value;
      if (tcInput && tcOutput) {
        data.test_cases.push({ input: tcInput, expected_output: tcOutput });
      }
      
      await api.post('/problems', data);
      document.getElementById('create-problem-modal').classList.add('hidden');
      this.loadProblems();
    } catch (err) {
      alert('Error: ' + err.message);
    }
  }
};
