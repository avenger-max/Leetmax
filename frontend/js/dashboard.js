// Dashboard Page
const dashboardPage = {
  async render() {
    const container = document.getElementById('app');
    
    if (!auth.requireAuth()) {
      container.innerHTML = this.renderLandingPage();
      return;
    }

    container.innerHTML = `<div class="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8"><div class="flex items-center justify-center py-20"><div class="spinner w-8 h-8 border-primary-500"></div></div></div>`;

    try {
      const profile = await auth.loadProfile();
      if (!profile) return;
      container.innerHTML = this.renderDashboard(profile);
    } catch (err) {
      container.innerHTML = `<div class="max-w-7xl mx-auto p-6"><div class="card p-8 text-center"><p class="text-red-400">Failed to load dashboard: ${err.message}</p></div></div>`;
    }
  },

  renderLandingPage() {
    return `
    <div class="min-h-screen">
      <!-- Hero -->
      <div class="relative overflow-hidden">
        <div class="absolute inset-0 bg-gradient-to-b from-primary-900/20 to-transparent"></div>
        <div class="max-w-7xl mx-auto px-6 pt-24 pb-16 relative">
          <div class="text-center max-w-3xl mx-auto animate-fade-in-up">
            <div class="inline-flex items-center gap-2 bg-primary-500/10 border border-primary-500/20 rounded-full px-4 py-1.5 text-sm text-primary-400 mb-6">
              ⚡ The Ultimate Coding Challenge Platform
            </div>
            <h1 class="text-5xl sm:text-6xl lg:text-7xl font-black mb-6 leading-tight">
              Level Up Your
              <span class="bg-gradient-to-r from-primary-400 via-purple-400 to-accent-500 bg-clip-text text-transparent"> Coding Skills</span>
            </h1>
            <p class="text-xl text-gray-400 mb-8 max-w-2xl mx-auto">Practice coding, solve puzzles, compete with others, and improve your programming skills in a fun, gamified environment.</p>
            <div class="flex flex-col sm:flex-row gap-3 justify-center">
              <button onclick="auth.showModal(); auth.isLogin=false; auth.toggleMode(); auth.toggleMode();" class="btn-primary text-lg px-8 py-3">🚀 Start Coding Free</button>
              <a href="#/problems" class="btn-secondary text-lg px-8 py-3 text-center">Browse Problems →</a>
            </div>
          </div>
        </div>
      </div>

      <!-- Features -->
      <div class="max-w-7xl mx-auto px-6 py-16">
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 stagger-children">
          ${[
            {icon:'📝', title:'500+ Problems', desc:'From easy to hard across algorithms, data structures, and more'},
            {icon:'🎮', title:'Gamified Learning', desc:'Earn XP, level up, unlock achievements, and maintain daily streaks'},
            {icon:'⚔️', title:'Multiplayer Arena', desc:'Battle other coders in real-time competitive matches'},
            {icon:'⏱️', title:'Time Attack', desc:'Race against the clock to solve problems under pressure'},
            {icon:'🐛', title:'Debug Challenges', desc:'Find and fix bugs in broken code to sharpen your skills'},
            {icon:'📊', title:'Algorithm Visualizer', desc:'Watch algorithms come to life with step-by-step animations'},
          ].map(f => `
            <div class="card card-glow animate-fade-in-up">
              <span class="text-3xl mb-3 block">${f.icon}</span>
              <h3 class="text-lg font-bold mb-2">${f.title}</h3>
              <p class="text-gray-400 text-sm">${f.desc}</p>
            </div>
          `).join('')}
        </div>
      </div>
    </div>`;
  },

  renderDashboard(p) {
    const levelProgress = p.progress || 0;
    return `
    <div class="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6 animate-fade-in">
      <!-- Welcome -->
      <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl sm:text-3xl font-bold">Welcome back, <span class="bg-gradient-to-r from-primary-400 to-accent-500 bg-clip-text text-transparent">${p.username}</span>! 👋</h1>
          <p class="text-gray-400 mt-1">Keep pushing — you're doing great!</p>
        </div>
        <a href="#/playground" class="btn-primary">🎮 Open Playground</a>
      </div>

      <!-- Stats Grid -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 stagger-children">
        <div class="stat-card animate-fade-in-up">
          <span class="stat-icon">⭐</span>
          <p class="text-2xl font-bold text-yellow-400">${p.xp || 0}</p>
          <p class="text-xs text-gray-400 mt-1">Total XP</p>
        </div>
        <div class="stat-card animate-fade-in-up">
          <span class="stat-icon">🎖️</span>
          <p class="text-2xl font-bold text-primary-400">Level ${p.level || 1}</p>
          <p class="text-xs text-gray-400 mt-1">Current Level</p>
        </div>
        <div class="stat-card animate-fade-in-up">
          <span class="stat-icon">✅</span>
          <p class="text-2xl font-bold text-green-400">${p.problems_solved || 0}</p>
          <p class="text-xs text-gray-400 mt-1">Problems Solved</p>
        </div>
        <div class="stat-card animate-fade-in-up">
          <span class="stat-icon">🔥</span>
          <p class="text-2xl font-bold text-orange-400">${p.current_streak || 0} days</p>
          <p class="text-xs text-gray-400 mt-1">Current Streak</p>
        </div>
      </div>

      <!-- Level Progress -->
      <div class="card">
        <div class="flex items-center justify-between mb-3">
          <span class="text-sm font-medium">Level ${p.level || 1} Progress</span>
          <span class="text-xs text-gray-400">${p.xpInLevel || 0} / ${p.xpForNextLevel || 50} XP</span>
        </div>
        <div class="progress-bar">
          <div class="progress-bar-fill" style="width: ${levelProgress}%"></div>
        </div>
        <p class="text-xs text-gray-500 mt-2">🏆 Rank #${p.rank || '-'} globally</p>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Quick Actions -->
        <div class="card">
          <h3 class="font-bold mb-4">⚡ Quick Actions</h3>
          <div class="grid grid-cols-2 gap-3">
            <a href="#/problems" class="p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-all text-center hover:scale-105">
              <span class="text-2xl block mb-1">📝</span><span class="text-xs">Solve Problems</span>
            </a>
            <a href="#/time-attack" class="p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-all text-center hover:scale-105">
              <span class="text-2xl block mb-1">⏱️</span><span class="text-xs">Time Attack</span>
            </a>
            <a href="#/arena" class="p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-all text-center hover:scale-105">
              <span class="text-2xl block mb-1">⚔️</span><span class="text-xs">Arena Battle</span>
            </a>
            <a href="#/debug" class="p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-all text-center hover:scale-105">
              <span class="text-2xl block mb-1">🐛</span><span class="text-xs">Debug Mode</span>
            </a>
            <a href="#/story" class="p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-all text-center hover:scale-105">
              <span class="text-2xl block mb-1">📖</span><span class="text-xs">Story Mode</span>
            </a>
            <a href="#/skill-map" class="p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-all text-center hover:scale-105">
              <span class="text-2xl block mb-1">🗺️</span><span class="text-xs">Skill Map</span>
            </a>
          </div>
        </div>

        <!-- Recent Submissions -->
        <div class="card">
          <h3 class="font-bold mb-4">📋 Recent Submissions</h3>
          <div class="space-y-2 max-h-64 overflow-y-auto">
            ${(p.recentSubmissions || []).length === 0 ? 
              '<p class="text-gray-500 text-sm text-center py-4">No submissions yet. Start solving!</p>' :
              (p.recentSubmissions || []).map(s => `
                <div class="flex items-center justify-between p-2.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.06] transition-colors">
                  <div class="flex items-center gap-2">
                    <span class="text-sm ${s.status === 'accepted' ? 'text-green-400' : 'text-red-400'}">${s.status === 'accepted' ? '✅' : '❌'}</span>
                    <div>
                      <p class="text-sm font-medium">${s.title}</p>
                      <p class="text-xs text-gray-500">${s.language} · ${new Date(s.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <span class="badge badge-${s.difficulty}">${s.difficulty}</span>
                </div>
              `).join('')}
          </div>
        </div>
      </div>

      <!-- Achievements Preview -->
      <div class="card">
        <div class="flex items-center justify-between mb-4">
          <h3 class="font-bold">🏆 Achievements</h3>
          <a href="#/profile" class="text-primary-400 text-sm hover:text-primary-300">View All →</a>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          ${(p.achievements || []).slice(0, 6).map(a => `
            <div class="achievement-card ${a.unlocked_at ? 'unlocked' : 'locked'} flex-col text-center p-3">
              <span class="text-2xl">${a.icon}</span>
              <p class="text-xs font-medium mt-1">${a.name}</p>
              ${a.unlocked_at ? '<span class="text-[10px] text-green-400">✓ Unlocked</span>' : '<span class="text-[10px] text-gray-600">🔒 Locked</span>'}
            </div>
          `).join('')}
        </div>
      </div>
    </div>`;
  }
};
