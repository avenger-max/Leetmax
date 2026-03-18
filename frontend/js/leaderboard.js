// Leaderboard Page
const leaderboardPage = {
  async render() {
    const container = document.getElementById('app');
    container.innerHTML = `
    <div class="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8 animate-fade-in">
      <h1 class="text-2xl font-bold mb-6">🏆 Global Leaderboard</h1>
      <div id="leaderboard-content">
        <div class="flex items-center justify-center py-12"><div class="spinner w-8 h-8 border-primary-500"></div></div>
      </div>
    </div>`;

    try {
      const data = await api.get('/leaderboard?limit=50');
      document.getElementById('leaderboard-content').innerHTML = this.renderTable(data.leaderboard);
    } catch (err) {
      document.getElementById('leaderboard-content').innerHTML = `<p class="text-red-400 text-center py-8">${err.message}</p>`;
    }
  },

  renderTable(users) {
    if (!users.length) return '<p class="text-gray-500 text-center py-8">No users yet. Be the first!</p>';
    
    // Top 3 podium
    const top3 = users.slice(0, 3);
    const rest = users.slice(3);
    const medals = ['🥇', '🥈', '🥉'];
    const podiumColors = ['from-yellow-500/20 to-yellow-600/5 border-yellow-500/30', 'from-gray-400/20 to-gray-500/5 border-gray-400/30', 'from-amber-600/20 to-amber-700/5 border-amber-600/30'];

    return `
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        ${top3.map((u, i) => `
          <div class="card bg-gradient-to-b ${podiumColors[i]} text-center p-6 animate-fade-in-up" style="animation-delay:${i*0.1}s">
            <span class="text-4xl block mb-2">${medals[i]}</span>
            <div class="w-16 h-16 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-2xl font-bold mx-auto mb-3">
              ${u.username[0].toUpperCase()}
            </div>
            <h3 class="font-bold text-lg">${u.username}</h3>
            <p class="text-yellow-400 font-semibold mt-1">⭐ ${u.xp} XP</p>
            <p class="text-sm text-gray-400">Level ${u.level} · ${u.problems_solved} solved</p>
            <p class="text-sm text-orange-400 mt-1">🔥 ${u.current_streak} streak</p>
          </div>
        `).join('')}
      </div>

      ${rest.length > 0 ? `
        <div class="card overflow-hidden p-0">
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b border-white/5 text-gray-400 text-xs uppercase">
                <th class="text-left p-3 pl-4">Rank</th>
                <th class="text-left p-3">User</th>
                <th class="text-right p-3">XP</th>
                <th class="text-right p-3">Level</th>
                <th class="text-right p-3">Solved</th>
                <th class="text-right p-3 pr-4">Streak</th>
              </tr>
            </thead>
            <tbody>
              ${rest.map((u, i) => `
                <tr class="border-b border-white/[0.03] hover:bg-white/[0.03] transition-colors animate-fade-in" style="animation-delay:${(i+3)*0.03}s">
                  <td class="p-3 pl-4 font-mono text-gray-500">#${u.rank}</td>
                  <td class="p-3 font-medium">${u.username}</td>
                  <td class="p-3 text-right text-yellow-400 font-semibold">${u.xp}</td>
                  <td class="p-3 text-right text-primary-400">${u.level}</td>
                  <td class="p-3 text-right">${u.problems_solved}</td>
                  <td class="p-3 pr-4 text-right text-orange-400">🔥${u.current_streak}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : ''}`;
  }
};
