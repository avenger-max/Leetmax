// Theme Module
const themes = {
  available: [
    { id: 'dark', name: 'Dark', icon: '🌙', preview: 'bg-gray-900', desc: 'Default dark theme' },
    { id: 'light', name: 'Light', icon: '☀️', preview: 'bg-white', desc: 'Clean light theme' },
    { id: 'neon', name: 'Neon Hacker', icon: '💚', preview: 'bg-green-950', desc: 'Cyberpunk neon glow' },
    { id: 'matrix', name: 'Matrix', icon: '🟢', preview: 'bg-black', desc: 'Enter the Matrix' },
    { id: 'vscode', name: 'VS Code', icon: '💙', preview: 'bg-gray-800', desc: 'Classic VS Code feel' },
  ],

  current: 'dark',
  _previousDark: 'dark', // track last dark theme for toggling back

  init() {
    const saved = localStorage.getItem('leetmax_theme') || 'dark';
    this.apply(saved);
    this.renderOptions();

    document.getElementById('theme-toggle-btn').addEventListener('click', () => {
      document.getElementById('theme-modal').classList.toggle('hidden');
    });
  },

  toggleDarkLight() {
    if (this.current === 'light') {
      // Switch to last used dark theme
      this.apply(this._previousDark || 'dark');
    } else {
      // Save current dark theme and switch to light
      this._previousDark = this.current;
      this.apply('light');
    }
    this.renderOptions();
  },

  isLightTheme() {
    return this.current === 'light';
  },

  apply(themeId) {
    this.current = themeId;
    document.documentElement.setAttribute('data-theme', themeId);
    localStorage.setItem('leetmax_theme', themeId);

    // Update body classes
    if (themeId === 'light') {
      document.body.classList.remove('bg-surface-300', 'text-gray-100');
      document.body.classList.add('bg-white', 'text-gray-900');
    } else {
      document.body.classList.remove('bg-white', 'text-gray-900');
      document.body.classList.add('bg-surface-300', 'text-gray-100');
    }

    // Update Monaco editor theme
    if (editorModule.monacoLoaded) {
      editorModule.updateTheme();
    }

    // Save to server if logged in
    if (api.isAuthenticated()) {
      api.put('/auth/theme', { theme: themeId }).catch(() => {});
    }
  },

  renderOptions() {
    const container = document.getElementById('theme-options');
    container.innerHTML = this.available.map(t => `
      <button onclick="themes.apply('${t.id}'); themes.renderOptions(); document.getElementById('theme-modal').classList.add('hidden');"
        class="p-4 rounded-xl border ${this.current === t.id ? 'border-primary-500 bg-primary-500/10' : 'border-white/10 hover:border-white/20'} 
        text-left transition-all hover:scale-105">
        <span class="text-2xl">${t.icon}</span>
        <p class="font-semibold mt-2 text-sm">${t.name}</p>
        <p class="text-xs text-gray-400 mt-0.5">${t.desc}</p>
        ${this.current === t.id ? '<span class="text-xs text-primary-400">✓ Active</span>' : ''}
      </button>
    `).join('');
  }
};
