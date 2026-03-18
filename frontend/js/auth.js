// Authentication Module
const auth = {
  user: null,
  isLogin: true,

  init() {
    const modal = document.getElementById('auth-modal');
    const form = document.getElementById('auth-form');
    const toggleBtn = document.getElementById('auth-toggle-btn');
    const overlay = document.getElementById('auth-overlay');

    form.addEventListener('submit', (e) => { e.preventDefault(); this.handleSubmit(); });
    toggleBtn.addEventListener('click', () => this.toggleMode());
    overlay.addEventListener('click', () => {
      if (api.isAuthenticated()) this.hideModal();
    });

    window.addEventListener('auth:expired', () => {
      this.user = null;
      this.showModal();
    });
  },

  toggleMode() {
    this.isLogin = !this.isLogin;
    const title = document.getElementById('auth-title');
    const subtitle = document.getElementById('auth-subtitle');
    const regFields = document.getElementById('register-fields');
    const submitBtn = document.getElementById('auth-submit-btn');
    const toggleText = document.getElementById('auth-toggle-text');
    const toggleBtn = document.getElementById('auth-toggle-btn');

    if (this.isLogin) {
      title.textContent = 'Welcome Back';
      subtitle.textContent = 'Sign in to continue your journey';
      regFields.classList.add('hidden');
      submitBtn.textContent = 'Sign In';
      toggleText.textContent = "Don't have an account?";
      toggleBtn.textContent = 'Sign Up';
    } else {
      title.textContent = 'Join LeetMax';
      subtitle.textContent = 'Create an account to start coding';
      regFields.classList.remove('hidden');
      submitBtn.textContent = 'Create Account';
      toggleText.textContent = 'Already have an account?';
      toggleBtn.textContent = 'Sign In';
    }
    document.getElementById('auth-error').classList.add('hidden');
  },

  async handleSubmit() {
    const email = document.getElementById('auth-email').value;
    const password = document.getElementById('auth-password').value;
    const errorEl = document.getElementById('auth-error');
    const submitBtn = document.getElementById('auth-submit-btn');

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner inline-block mr-2"></span>Please wait...';
    errorEl.classList.add('hidden');

    try {
      let data;
      if (this.isLogin) {
        data = await api.post('/auth/login', { email, password });
      } else {
        const username = document.getElementById('auth-username').value;
        if (!username) throw new Error('Username is required');
        data = await api.post('/auth/register', { username, email, password });
      }

      api.setToken(data.token);
      this.user = data.user;
      this.hideModal();
      this.updateUI();
      window.dispatchEvent(new Event('auth:login'));
      
      if (typeof app !== 'undefined') app.navigate(location.hash || '#/');
    } catch (err) {
      errorEl.textContent = err.message;
      errorEl.classList.remove('hidden');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = this.isLogin ? 'Sign In' : 'Create Account';
    }
  },

  showModal() {
    document.getElementById('auth-modal').classList.remove('hidden');
  },

  hideModal() {
    document.getElementById('auth-modal').classList.add('hidden');
  },

  async loadProfile() {
    if (!api.isAuthenticated()) return null;
    try {
      this.user = await api.get('/auth/profile');
      this.updateUI();
      return this.user;
    } catch (err) {
      console.error('Failed to load profile:', err);
      return null;
    }
  },

  updateUI() {
    const navArea = document.getElementById('nav-user-area');
    const statsBar = document.getElementById('user-stats-bar');

    if (this.user) {
      document.getElementById('nav-xp').textContent = this.user.xp || 0;
      document.getElementById('nav-level').textContent = this.user.level || 1;
      document.getElementById('nav-streak').textContent = this.user.current_streak || 0;
      statsBar.classList.remove('hidden');
      
      navArea.innerHTML = `
        <div class="flex items-center gap-2">
          <a href="#/profile" class="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-white/10 transition-colors">
            <div class="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-white font-bold text-sm">
              ${(this.user.username || 'U')[0].toUpperCase()}
            </div>
            <span class="text-sm font-medium hidden lg:inline">${this.user.username}</span>
          </a>
          <button onclick="auth.logout()" class="text-gray-400 hover:text-red-400 text-sm p-2 rounded-lg hover:bg-white/10 transition-colors" title="Logout">
            🚪
          </button>
        </div>`;
    } else {
      statsBar.classList.add('hidden');
      navArea.innerHTML = `<button onclick="auth.showModal()" class="btn-primary text-sm py-2 px-4">Sign In</button>`;
    }
  },

  logout() {
    api.setToken(null);
    this.user = null;
    this.updateUI();
    window.location.hash = '#/';
    this.showModal();
  },

  requireAuth() {
    if (!api.isAuthenticated()) {
      this.showModal();
      return false;
    }
    return true;
  }
};
