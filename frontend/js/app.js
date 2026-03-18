// LeetMax SPA Router & App Init
const app = {
  currentPage: null,

  init() {
    // Init modules
    auth.init();
    themes.init();

    // Router
    window.addEventListener('hashchange', () => this.navigate(location.hash));
    window.addEventListener('auth:login', () => this.navigate(location.hash));

    // Hide loading screen
    setTimeout(() => {
      document.getElementById('loading-screen').style.opacity = '0';
      setTimeout(() => {
        document.getElementById('loading-screen').style.display = 'none';
        document.getElementById('main-nav').classList.remove('hidden');
      }, 300);
    }, 800);

    // Check auth & route
    if (api.isAuthenticated()) {
      auth.loadProfile().then(() => this.navigate(location.hash || '#/'));
    } else {
      auth.updateUI();
      this.navigate(location.hash || '#/');
    }
  },

  navigate(hash) {
    // Cleanup
    editorModule.disposeAll();
    clearInterval(timeAttackPage.timerInterval);
    clearInterval(arenaPage.pollInterval);

    const path = hash.replace('#', '') || '/';
    const parts = path.split('/').filter(Boolean);

    // Update nav active state
    document.querySelectorAll('[data-page]').forEach(el => {
      el.classList.toggle('active', el.getAttribute('data-page') === parts[0] || 
        (parts[0] === '' && el.getAttribute('data-page') === 'dashboard'));
    });

    // Route
    if (path === '/' || path === '') {
      this.currentPage = 'dashboard';
      dashboardPage.render();
    } else if (parts[0] === 'problems') {
      this.currentPage = 'problems';
      problemsPage.render();
    } else if (parts[0] === 'solve' && parts[1]) {
      this.currentPage = 'solve';
      solvePage.render(parts[1]);
    } else if (parts[0] === 'playground') {
      this.currentPage = 'playground';
      playgroundPage.render();
    } else if (parts[0] === 'leaderboard') {
      this.currentPage = 'leaderboard';
      leaderboardPage.render();
    } else if (parts[0] === 'profile') {
      this.currentPage = 'profile';
      profilePage.render();
    } else if (parts[0] === 'arena') {
      this.currentPage = 'arena';
      arenaPage.render();
    } else if (parts[0] === 'time-attack') {
      this.currentPage = 'time-attack';
      timeAttackPage.render();
    } else if (parts[0] === 'debug') {
      this.currentPage = 'debug';
      debugModePage.render();
    } else if (parts[0] === 'visualization') {
      this.currentPage = 'visualization';
      visualizationPage.render();
    } else if (parts[0] === 'skill-map') {
      this.currentPage = 'skill-map';
      skillMapPage.render();
    } else if (parts[0] === 'story') {
      this.currentPage = 'story';
      storyModePage.render();
    } else if (parts[0] === 'portfolio') {
      this.currentPage = 'portfolio';
      portfolioPage.render();
    } else if (parts[0] === 'admin') {
      this.currentPage = 'admin';
      adminPage.render();
    } else {
      this.currentPage = 'dashboard';
      dashboardPage.render();
    }

    // Scroll to top
    window.scrollTo(0, 0);
  },

  showAchievement(achievement) {
    const toast = document.getElementById('achievement-toast');
    document.getElementById('achievement-icon').textContent = achievement.icon;
    document.getElementById('achievement-name').textContent = achievement.name;
    toast.classList.remove('hidden');
    setTimeout(() => toast.classList.add('hidden'), 4000);
  },

  showLevelUp() {
    const toast = document.getElementById('levelup-toast');
    const level = auth.user ? auth.user.level : '?';
    document.getElementById('levelup-level').textContent = level;
    toast.classList.remove('hidden');
    setTimeout(() => toast.classList.add('hidden'), 3000);
  }
};

// Boot
document.addEventListener('DOMContentLoaded', () => app.init());
