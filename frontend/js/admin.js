// Admin Dashboard Module — with separate login
const adminPage = {
  adminToken: localStorage.getItem('leetmax_admin_token'),

  isAdminLoggedIn() {
    return !!this.adminToken;
  },

  setAdminToken(token) {
    this.adminToken = token;
    if (token) localStorage.setItem('leetmax_admin_token', token);
    else localStorage.removeItem('leetmax_admin_token');
  },

  async adminRequest(method, path, body = null) {
    const headers = { 'Content-Type': 'application/json' };
    if (this.adminToken) headers['Authorization'] = `Bearer ${this.adminToken}`;
    const options = { method, headers };
    if (body && method !== 'GET') options.body = JSON.stringify(body);
    const res = await fetch(`/api/admin${path}`, options);
    const data = await res.json();
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        this.setAdminToken(null);
        this.render(); // re-render to show login
      }
      throw new Error(data.error || `HTTP ${res.status}`);
    }
    return data;
  },

  async render() {
    const app = document.getElementById('app');

    // If not admin-logged-in, show login screen
    if (!this.isAdminLoggedIn()) {
      this.renderLogin(app);
      return;
    }

    // Verify token is still valid
    try {
      await this.adminRequest('GET', '/verify');
    } catch (e) {
      this.renderLogin(app);
      return;
    }

    // Render admin dashboard
    app.innerHTML = `
      <div class="max-w-7xl mx-auto px-4 py-8">
        <div class="flex items-center justify-between mb-8">
          <h1 class="text-3xl font-bold">🛡️ Admin Dashboard</h1>
          <div class="flex gap-3">
            <button onclick="adminPage.refresh()" class="btn-secondary">🔄 Refresh</button>
            <button onclick="adminPage.logout()" class="px-4 py-2 bg-red-500/10 text-red-400 rounded-xl text-sm hover:bg-red-500/20 transition-colors font-medium">🔒 Logout Admin</button>
          </div>
        </div>

        <!-- Stats Cards -->
        <div id="admin-stats" class="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          <div class="stat-card animate-fade-in-up">
            <div class="text-2xl font-bold text-primary-400" id="stat-users">-</div>
            <div class="text-sm text-gray-400">Total Users</div>
            <div class="stat-icon">👥</div>
          </div>
          <div class="stat-card animate-fade-in-up" style="animation-delay:0.05s">
            <div class="text-2xl font-bold text-green-400" id="stat-problems">-</div>
            <div class="text-sm text-gray-400">Problems</div>
            <div class="stat-icon">📝</div>
          </div>
          <div class="stat-card animate-fade-in-up" style="animation-delay:0.1s">
            <div class="text-2xl font-bold text-yellow-400" id="stat-submissions">-</div>
            <div class="text-sm text-gray-400">Submissions</div>
            <div class="stat-icon">📊</div>
          </div>
          <div class="stat-card animate-fade-in-up" style="animation-delay:0.15s">
            <div class="text-2xl font-bold text-emerald-400" id="stat-accepted">-</div>
            <div class="text-sm text-gray-400">Accepted</div>
            <div class="stat-icon">✅</div>
          </div>
          <div class="stat-card animate-fade-in-up" style="animation-delay:0.2s">
            <div class="text-2xl font-bold text-pink-400" id="stat-matches">-</div>
            <div class="text-sm text-gray-400">Arena Matches</div>
            <div class="stat-icon">⚔️</div>
          </div>
        </div>

        <!-- Tabs -->
        <div class="tab-bar mb-6">
          <button class="tab-btn active" onclick="adminPage.switchTab('users', this)">👥 Users</button>
          <button class="tab-btn" onclick="adminPage.switchTab('submissions', this)">📊 Submissions</button>
          <button class="tab-btn" onclick="adminPage.switchTab('achievements', this)">🏆 Achievements</button>
        </div>

        <!-- Tab Content -->
        <div id="admin-tab-content">
          <div class="text-center py-8"><div class="spinner mx-auto"></div></div>
        </div>
      </div>
    `;

    this.loadStats();
    this.loadUsers();
  },

  renderLogin(app) {
    app.innerHTML = `
      <div class="min-h-[80vh] flex items-center justify-center">
        <div class="w-full max-w-md">
          <div class="card p-8 animate-fade-in-up">
            <div class="text-center mb-8">
              <span class="text-5xl mb-4 block">🛡️</span>
              <h2 class="text-2xl font-bold bg-gradient-to-r from-red-400 to-orange-400 bg-clip-text text-transparent">Admin Access</h2>
              <p class="text-gray-400 text-sm mt-2">Enter admin credentials to continue</p>
            </div>
            
            <form id="admin-login-form" onsubmit="adminPage.handleLogin(event)" class="space-y-4">
              <div>
                <label class="block text-sm text-gray-400 mb-1">Admin Username</label>
                <input type="text" id="admin-username" class="form-input" placeholder="admin" required autocomplete="off">
              </div>
              <div>
                <label class="block text-sm text-gray-400 mb-1">Admin Password</label>
                <input type="password" id="admin-password" class="form-input" placeholder="••••••••" required>
              </div>
              <div id="admin-login-error" class="text-red-400 text-sm hidden"></div>
              <button type="submit" id="admin-login-btn" class="w-full py-3 bg-gradient-to-r from-red-500 to-orange-500 text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-red-500/25 transition-all">
                🔓 Login as Admin
              </button>
            </form>

            <div class="mt-6 text-center">
              <a href="#/" class="text-sm text-gray-500 hover:text-gray-300 transition-colors">← Back to LeetMax</a>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  async handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('admin-username').value;
    const password = document.getElementById('admin-password').value;
    const errorEl = document.getElementById('admin-login-error');
    const btn = document.getElementById('admin-login-btn');
    
    btn.disabled = true;
    btn.textContent = '⏳ Verifying...';
    errorEl.classList.add('hidden');

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Login failed');
      }

      this.setAdminToken(data.token);
      this.render(); // re-render to show dashboard
    } catch (err) {
      errorEl.textContent = err.message;
      errorEl.classList.remove('hidden');
      btn.disabled = false;
      btn.textContent = '🔓 Login as Admin';
    }
  },

  logout() {
    this.setAdminToken(null);
    location.hash = '#/';
  },

  async loadStats() {
    try {
      const stats = await this.adminRequest('GET', '/stats');
      document.getElementById('stat-users').textContent = stats.totalUsers;
      document.getElementById('stat-problems').textContent = stats.totalProblems;
      document.getElementById('stat-submissions').textContent = stats.totalSubmissions;
      document.getElementById('stat-accepted').textContent = stats.acceptedSubmissions;
      document.getElementById('stat-matches').textContent = stats.totalMatches;
    } catch (e) {
      console.error('Failed to load admin stats:', e);
    }
  },

  switchTab(tab, btn) {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    if (tab === 'users') this.loadUsers();
    else if (tab === 'submissions') this.loadSubmissions();
    else if (tab === 'achievements') this.loadAchievements();
  },

  async loadUsers() {
    const container = document.getElementById('admin-tab-content');
    try {
      const users = await this.adminRequest('GET', '/users');
      if (users.length === 0) {
        container.innerHTML = '<p class="text-center text-gray-400 py-8">No users found.</p>';
        return;
      }
      container.innerHTML = `
        <div class="card overflow-hidden p-0">
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b border-white/10 text-left">
                <th class="px-4 py-3 text-gray-400 font-medium">ID</th>
                <th class="px-4 py-3 text-gray-400 font-medium">Username</th>
                <th class="px-4 py-3 text-gray-400 font-medium">Email</th>
                <th class="px-4 py-3 text-gray-400 font-medium">XP</th>
                <th class="px-4 py-3 text-gray-400 font-medium">Level</th>
                <th class="px-4 py-3 text-gray-400 font-medium">Solved</th>
                <th class="px-4 py-3 text-gray-400 font-medium">Streak</th>
                <th class="px-4 py-3 text-gray-400 font-medium">Joined</th>
                <th class="px-4 py-3 text-gray-400 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${users.map(u => `
                <tr class="border-b border-white/5 hover:bg-white/[0.03] transition-colors" id="user-row-${u.id}">
                  <td class="px-4 py-3 font-mono text-xs text-gray-500">${u.id}</td>
                  <td class="px-4 py-3">
                    <div class="flex items-center gap-2">
                      <div class="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-white text-xs font-bold">
                        ${u.username[0].toUpperCase()}
                      </div>
                      <span class="font-medium">${u.username}</span>
                    </div>
                  </td>
                  <td class="px-4 py-3 text-gray-400">${u.email}</td>
                  <td class="px-4 py-3"><span class="text-yellow-400">⭐ ${u.xp}</span></td>
                  <td class="px-4 py-3"><span class="text-primary-400">Lv.${u.level}</span></td>
                  <td class="px-4 py-3"><span class="text-green-400">${u.problems_solved}</span></td>
                  <td class="px-4 py-3"><span class="text-orange-400">🔥 ${u.current_streak}</span></td>
                  <td class="px-4 py-3 text-gray-500 text-xs">${new Date(u.created_at).toLocaleDateString()}</td>
                  <td class="px-4 py-3">
                    <button onclick="adminPage.deleteUser(${u.id}, '${u.username}')" 
                      class="px-3 py-1 bg-red-500/10 text-red-400 rounded-lg text-xs hover:bg-red-500/20 transition-colors">
                      🗑️ Delete
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        <p class="text-center text-gray-500 text-sm mt-4">Total: ${users.length} user${users.length !== 1 ? 's' : ''}</p>
      `;
    } catch (e) {
      container.innerHTML = '<p class="text-center text-red-400 py-8">Failed to load users.</p>';
    }
  },

  async loadSubmissions() {
    const container = document.getElementById('admin-tab-content');
    container.innerHTML = '<div class="text-center py-8"><div class="spinner mx-auto"></div></div>';
    try {
      const submissions = await this.adminRequest('GET', '/submissions');
      if (submissions.length === 0) {
        container.innerHTML = '<p class="text-center text-gray-400 py-8">No submissions yet.</p>';
        return;
      }
      const statusColors = {
        accepted: 'text-green-400',
        wrong_answer: 'text-red-400',
        runtime_error: 'text-orange-400',
        time_limit_exceeded: 'text-yellow-400',
        compilation_error: 'text-red-400',
        pending: 'text-gray-400'
      };
      container.innerHTML = `
        <div class="card overflow-hidden p-0">
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b border-white/10 text-left">
                <th class="px-4 py-3 text-gray-400 font-medium">ID</th>
                <th class="px-4 py-3 text-gray-400 font-medium">User</th>
                <th class="px-4 py-3 text-gray-400 font-medium">Problem</th>
                <th class="px-4 py-3 text-gray-400 font-medium">Language</th>
                <th class="px-4 py-3 text-gray-400 font-medium">Status</th>
                <th class="px-4 py-3 text-gray-400 font-medium">Time</th>
              </tr>
            </thead>
            <tbody>
              ${submissions.map(s => `
                <tr class="border-b border-white/5 hover:bg-white/[0.03] transition-colors">
                  <td class="px-4 py-3 font-mono text-xs text-gray-500">${s.id}</td>
                  <td class="px-4 py-3 font-medium">${s.username}</td>
                  <td class="px-4 py-3">
                    ${s.problem_title}
                    <span class="badge badge-${s.difficulty} ml-2">${s.difficulty}</span>
                  </td>
                  <td class="px-4 py-3 text-gray-400">${s.language}</td>
                  <td class="px-4 py-3">
                    <span class="${statusColors[s.status] || 'text-gray-400'} font-medium">
                      ${s.status === 'accepted' ? '✅' : s.status === 'wrong_answer' ? '❌' : '⚠️'} ${s.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td class="px-4 py-3 text-gray-500 text-xs">${new Date(s.created_at).toLocaleString()}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        <p class="text-center text-gray-500 text-sm mt-4">Showing last ${submissions.length} submissions</p>
      `;
    } catch (e) {
      container.innerHTML = '<p class="text-center text-red-400 py-8">Failed to load submissions.</p>';
    }
  },

  async loadAchievements() {
    const container = document.getElementById('admin-tab-content');
    container.innerHTML = '<div class="text-center py-8"><div class="spinner mx-auto"></div></div>';
    try {
      const achievements = await this.adminRequest('GET', '/achievements');
      container.innerHTML = `
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          ${achievements.map(a => `
            <div class="achievement-card ${a.unlocked_count > 0 ? 'unlocked' : 'locked'}">
              <span class="text-3xl">${a.icon}</span>
              <div class="flex-1">
                <div class="font-medium">${a.name}</div>
                <div class="text-xs text-gray-400">${a.description}</div>
                <div class="flex items-center gap-3 mt-1">
                  <span class="text-xs text-yellow-400">+${a.xp_reward} XP</span>
                  <span class="badge badge-${a.rarity === 'legendary' ? 'hard' : a.rarity === 'epic' ? 'medium' : 'easy'}">${a.rarity}</span>
                  <span class="text-xs text-gray-500">${a.unlocked_count} unlocked</span>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    } catch (e) {
      container.innerHTML = '<p class="text-center text-red-400 py-8">Failed to load achievements.</p>';
    }
  },

  async deleteUser(userId, username) {
    if (!confirm(`Are you sure you want to delete user "${username}"? This will remove all their data.`)) return;
    try {
      await this.adminRequest('DELETE', `/users/${userId}`);
      const row = document.getElementById(`user-row-${userId}`);
      if (row) {
        row.style.opacity = '0';
        row.style.transform = 'translateX(50px)';
        row.style.transition = 'all 0.3s';
        setTimeout(() => row.remove(), 300);
      }
      this.loadStats();
    } catch (e) {
      alert(e.message || 'Failed to delete user');
    }
  },

  refresh() {
    this.render();
  }
};
