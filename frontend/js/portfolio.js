// Portfolio Page
const portfolioPage = {
  async render() {
    if (!auth.requireAuth()) return;
    const container = document.getElementById('app');
    container.innerHTML = `
    <div class="max-w-3xl mx-auto p-4 sm:p-6 lg:p-8 animate-fade-in">
      <h1 class="text-2xl font-bold mb-1">📄 Portfolio Export</h1>
      <p class="text-gray-400 text-sm mb-6">Download your coding profile as a PDF</p>
      <div id="portfolio-content">
        <div class="flex items-center justify-center py-12"><div class="spinner w-8 h-8 border-primary-500"></div></div>
      </div>
    </div>`;

    try {
      const data = await api.get('/portfolio/data');
      document.getElementById('portfolio-content').innerHTML = this.renderPreview(data);
    } catch (err) {
      document.getElementById('portfolio-content').innerHTML = `<p class="text-red-400">${err.message}</p>`;
    }
  },

  renderPreview(data) {
    const u = data.user;
    return `
    <div class="card bg-gradient-to-b from-surface-50 to-surface-100 p-8 space-y-6">
      <div class="text-center">
        <div class="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-3xl font-bold mx-auto">${u.username[0].toUpperCase()}</div>
        <h2 class="text-2xl font-bold mt-3">${u.username}</h2>
        <p class="text-gray-400 text-sm">${u.email}</p>
      </div>

      <div class="grid grid-cols-4 gap-4 text-center">
        <div><p class="text-2xl font-bold text-yellow-400">${u.xp}</p><p class="text-xs text-gray-400">XP</p></div>
        <div><p class="text-2xl font-bold text-primary-400">${u.level}</p><p class="text-xs text-gray-400">Level</p></div>
        <div><p class="text-2xl font-bold text-green-400">${u.problems_solved}</p><p class="text-xs text-gray-400">Solved</p></div>
        <div><p class="text-2xl font-bold text-orange-400">#${data.rank}</p><p class="text-xs text-gray-400">Rank</p></div>
      </div>

      ${data.achievements.length > 0 ? `
        <div>
          <h3 class="font-bold mb-3">🏆 Achievements</h3>
          <div class="flex flex-wrap gap-2">
            ${data.achievements.map(a => `
              <span class="px-3 py-1.5 rounded-lg bg-white/5 text-sm">${a.icon} ${a.name}</span>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <div class="text-center pt-4">
        <button onclick="portfolioPage.download()" class="btn-primary px-8 py-3 text-lg">📄 Download PDF Portfolio</button>
      </div>
    </div>`;
  },

  async download() {
    try {
      const response = await fetch('/api/portfolio/export', { headers: { Authorization: `Bearer ${api.token}` } });
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'leetmax-portfolio.pdf';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert('Export failed: ' + err.message);
    }
  }
};
