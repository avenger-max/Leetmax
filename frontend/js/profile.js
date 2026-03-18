// Profile Page
const profilePage = {
  async render() {
    if (!auth.requireAuth()) return;
    const container = document.getElementById('app');
    container.innerHTML = `<div class="max-w-4xl mx-auto p-6"><div class="flex items-center justify-center py-20"><div class="spinner w-8 h-8 border-primary-500"></div></div></div>`;

    try {
      const profile = await auth.loadProfile();
      container.innerHTML = this.renderProfile(profile);
    } catch (err) {
      container.innerHTML = `<div class="max-w-4xl mx-auto p-6 text-center text-red-400">${err.message}</div>`;
    }
  },

  renderProfile(p) {
    return `
    <div class="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6 animate-fade-in">
      <!-- Header -->
      <div class="card bg-gradient-to-r from-primary-900/30 to-accent-900/20 p-8">
        <div class="flex items-center gap-6">
          <div class="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-3xl font-bold text-white shrink-0">
            ${p.username[0].toUpperCase()}
          </div>
          <div class="flex-1">
            <h1 class="text-2xl font-bold">${p.username}</h1>
            <p class="text-gray-400 text-sm">${p.email} · Member since ${new Date(p.created_at).toLocaleDateString()}</p>
            <div class="flex gap-6 mt-3">
              <span class="text-yellow-400 font-semibold">⭐ ${p.xp} XP</span>
              <span class="text-primary-400 font-semibold">🎖️ Level ${p.level}</span>
              <span class="text-green-400 font-semibold">✅ ${p.problems_solved} solved</span>
              <span class="text-orange-400 font-semibold">🔥 ${p.current_streak} streak</span>
            </div>
          </div>
          <div class="text-right shrink-0">
            <p class="text-3xl font-black text-primary-400">#${p.rank}</p>
            <p class="text-xs text-gray-500">Global Rank</p>
            <a href="#" onclick="event.preventDefault(); profilePage.exportPortfolio()" class="btn-secondary text-xs mt-2 inline-block">📄 Export PDF</a>
          </div>
        </div>
      </div>

      <!-- Level Progress -->
      <div class="card">
        <div class="flex justify-between text-sm mb-2">
          <span>Level ${p.level} → ${p.level + 1}</span>
          <span class="text-gray-400">${p.xpInLevel} / ${p.xpForNextLevel} XP</span>
        </div>
        <div class="progress-bar">
          <div class="progress-bar-fill" style="width: ${p.progress || 0}%"></div>
        </div>
      </div>

      <!-- Achievements -->
      <div class="card">
        <h3 class="font-bold mb-4">🏆 Achievements (${(p.achievements || []).filter(a => a.unlocked_at).length}/${(p.achievements || []).length})</h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          ${(p.achievements || []).map(a => `
            <div class="achievement-card ${a.unlocked_at ? 'unlocked' : 'locked'}">
              <span class="text-2xl">${a.icon}</span>
              <div class="flex-1">
                <p class="font-semibold text-sm">${a.name}</p>
                <p class="text-xs text-gray-400">${a.description}</p>
                ${a.unlocked_at ? `<p class="text-[10px] text-green-400 mt-0.5">Unlocked ${new Date(a.unlocked_at).toLocaleDateString()}</p>` : ''}
              </div>
              <span class="badge badge-${a.rarity === 'legendary' ? 'hard' : a.rarity === 'epic' ? 'medium' : 'easy'} text-[10px]">${a.rarity}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Recent Activity -->
      <div class="card">
        <h3 class="font-bold mb-4">📋 Recent Submissions</h3>
        <div class="space-y-2">
          ${(p.recentSubmissions || []).map(s => `
            <div class="flex items-center justify-between p-3 rounded-lg bg-white/[0.03]">
              <div class="flex items-center gap-3">
                <span class="${s.status === 'accepted' ? 'text-green-400' : 'text-red-400'}">${s.status === 'accepted' ? '✅' : '❌'}</span>
                <div><p class="text-sm font-medium">${s.title}</p><p class="text-xs text-gray-500">${s.language} · ${new Date(s.created_at).toLocaleString()}</p></div>
              </div>
              <span class="badge badge-${s.difficulty}">${s.difficulty}</span>
            </div>
          `).join('')}
        </div>
      </div>
    </div>`;
  },

  async exportPortfolio() {
    try {
      const response = await fetch('/api/portfolio/export', { headers: { Authorization: `Bearer ${api.token}` } });
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `leetmax-portfolio.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert('Export failed: ' + err.message);
    }
  }
};
