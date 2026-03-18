// Story Mode Page
const storyModePage = {
  async render() {
    if (!auth.requireAuth()) return;
    const container = document.getElementById('app');
    container.innerHTML = `
    <div class="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8 animate-fade-in">
      <span class="text-4xl block mb-2">📖</span>
      <h1 class="text-2xl font-bold mb-1">Coding Story Mode</h1>
      <p class="text-gray-400 text-sm mb-6">Embark on a coding adventure! Complete missions to progress through the story.</p>
      <div id="story-missions">
        <div class="flex items-center justify-center py-12"><div class="spinner w-8 h-8 border-primary-500"></div></div>
      </div>
    </div>`;

    try {
      const missions = await api.get('/challenges/story');
      document.getElementById('story-missions').innerHTML = this.renderMissions(missions);
    } catch (err) {
      document.getElementById('story-missions').innerHTML = `<p class="text-red-400">${err.message}</p>`;
    }
  },

  renderMissions(missions) {
    if (!missions.length) return '<p class="text-gray-500 text-center py-8">No story missions yet — coming soon!</p>';

    return `
    <div class="relative">
      <div class="absolute left-8 top-0 bottom-0 w-px bg-gradient-to-b from-primary-500 to-primary-500/20"></div>
      <div class="space-y-6">
        ${missions.map((m, i) => {
          const isCompleted = m.user_status === 'solved';
          const isLocked = !m.is_unlocked;
          const isActive = m.is_unlocked && !isCompleted;

          return `
          <div class="relative pl-20 animate-fade-in-up" style="animation-delay:${i*0.1}s">
            <div class="absolute left-4 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold z-10 
              ${isCompleted ? 'bg-green-500' : isActive ? 'bg-primary-500 animate-glow-pulse' : 'bg-gray-700'}">
              ${isCompleted ? '✓' : i + 1}
            </div>
            <div class="card ${isLocked ? 'opacity-50' : isActive ? 'border-primary-500/30 bg-primary-900/10' : 'border-green-500/20'} 
              ${isActive ? 'cursor-pointer hover:border-primary-500/50' : ''}"
              ${isActive ? `onclick="location.hash='#/solve/${m.id}'"` : ''}>
              <div class="flex items-center gap-3 mb-2">
                <span class="text-2xl">${isCompleted ? '✅' : isLocked ? '🔒' : '⭐'}</span>
                <div>
                  <h3 class="font-bold text-lg">${m.story_title || m.title}</h3>
                  <span class="badge badge-${m.difficulty}">${m.difficulty}</span>
                  <span class="text-xs text-gray-500 ml-2">+${m.points} XP</span>
                </div>
              </div>
              <p class="text-gray-400 text-sm leading-relaxed">${m.story_narrative || m.description?.substring(0, 150) + '...'}</p>
              ${isActive ? '<p class="text-primary-400 text-sm mt-3 font-medium">→ Start Mission</p>' : ''}
              ${isCompleted ? '<p class="text-green-400 text-sm mt-2">✓ Mission Complete</p>' : ''}
              ${isLocked ? '<p class="text-gray-600 text-sm mt-2">🔒 Complete previous mission to unlock</p>' : ''}
            </div>
          </div>`;
        }).join('')}
      </div>
    </div>`;
  }
};
