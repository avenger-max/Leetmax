// Skill Map / Learning Roadmap
const skillMapPage = {
  async render() {
    if (!auth.requireAuth()) return;
    const container = document.getElementById('app');
    container.innerHTML = `
    <div class="max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 animate-fade-in">
      <h1 class="text-2xl font-bold mb-1">🗺️ Skill Map</h1>
      <p class="text-gray-400 text-sm mb-6">Your learning roadmap — solve problems to unlock skills</p>
      <div id="skill-map-content">
        <div class="flex items-center justify-center py-12"><div class="spinner w-8 h-8 border-primary-500"></div></div>
      </div>
    </div>`;

    try {
      const profile = await auth.loadProfile();
      const skills = profile.skills || [];
      document.getElementById('skill-map-content').innerHTML = this.renderMap(skills);
    } catch (err) {
      document.getElementById('skill-map-content').innerHTML = `<p class="text-red-400">${err.message}</p>`;
    }
  },

  renderMap(skills) {
    const defaultSkills = [
      { skill_name: 'Arrays', icon: '📦', color: '#10b981', reqProblems: 3 },
      { skill_name: 'Strings', icon: '🔤', color: '#3b82f6', reqProblems: 3 },
      { skill_name: 'Hashing', icon: '#️⃣', color: '#8b5cf6', reqProblems: 4 },
      { skill_name: 'Sorting', icon: '📊', color: '#f59e0b', reqProblems: 4 },
      { skill_name: 'Binary Search', icon: '🔍', color: '#ef4444', reqProblems: 5 },
      { skill_name: 'Recursion', icon: '🔄', color: '#ec4899', reqProblems: 5 },
      { skill_name: 'Graphs', icon: '🕸️', color: '#14b8a6', reqProblems: 6 },
      { skill_name: 'Trees', icon: '🌲', color: '#22c55e', reqProblems: 6 },
      { skill_name: 'Dynamic Programming', icon: '📐', color: '#f97316', reqProblems: 7 },
      { skill_name: 'Math', icon: '🔢', color: '#a855f7', reqProblems: 5 },
    ];

    const skillMap = {};
    skills.forEach(s => skillMap[s.skill_name] = s);

    return `
    <div class="relative">
      <!-- Path connecting nodes -->
      <div class="absolute left-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-primary-500/50 to-transparent -translate-x-1/2 hidden lg:block"></div>
      
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        ${defaultSkills.map((ds, i) => {
          const skill = skillMap[ds.skill_name] || { problems_solved: 0, problems_required: ds.reqProblems, is_unlocked: i < 2 };
          const progress = Math.min(100, (skill.problems_solved / (skill.problems_required || 5)) * 100);
          const isComplete = progress >= 100;
          const isLocked = !skill.is_unlocked;

          return `
            <div class="card ${isLocked ? 'opacity-50 grayscale' : isComplete ? 'border-green-500/30' : 'border-primary-500/20'} 
              relative animate-fade-in-up" style="animation-delay:${i*0.05}s">
              ${isComplete ? '<div class="absolute -top-2 -right-2 text-xl">✅</div>' : ''}
              ${isLocked ? '<div class="absolute -top-2 -right-2 text-xl">🔒</div>' : ''}
              <div class="flex items-center gap-4">
                <div class="w-14 h-14 rounded-xl flex items-center justify-center text-2xl shrink-0" 
                  style="background:${ds.color}20; border: 1px solid ${ds.color}40">
                  ${ds.icon}
                </div>
                <div class="flex-1">
                  <h3 class="font-bold">${ds.skill_name}</h3>
                  <div class="flex items-center gap-2 mt-1">
                    <div class="progress-bar flex-1 h-2">
                      <div class="progress-bar-fill h-full" style="width:${progress}%; background:${ds.color}"></div>
                    </div>
                    <span class="text-xs text-gray-400">${skill.problems_solved}/${skill.problems_required || 5}</span>
                  </div>
                  <p class="text-xs text-gray-500 mt-1">${isLocked ? 'Solve more problems to unlock' : isComplete ? 'Mastered! 🎉' : 'Keep solving problems'}</p>
                </div>
              </div>
            </div>`;
        }).join('')}
      </div>
    </div>`;
  }
};
