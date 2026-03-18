# LeetMax — Modern Coding Challenge Platform

A full-stack coding challenge platform combining LeetCode + Duolingo + VS Code, built with HTML/Tailwind CSS/JavaScript, Node.js/Express, MySQL, Monaco Editor, and Judge0 API.

## 🚀 Features

- **Coding Playground** — Monaco Editor with multi-language support (Python, JavaScript, Java, C++)
- **Problem Solving** — Browse and solve coding challenges with real-time Judge0 evaluation
- **Gamification** — XP points, levels, achievements, daily streaks, and progress tracking
- **Multiplayer Arena** — Real-time competitive coding battles
- **Time Attack Mode** — Timed challenges with bonus XP
- **Debug Challenges** — Find and fix bugs in broken code
- **Algorithm Visualizer** — Step-by-step sorting algorithm animations
- **Story Mode** — Narrative-driven coding missions
- **Skill Map** — Visual learning roadmap with unlock progression
- **Leaderboard** — Global ranking system
- **Theme Customization** — 5 themes (Dark, Light, Neon Hacker, Matrix, VS Code)
- **Portfolio Export** — Download your coding profile as PDF
- **User-Created Problems** — Community-contributed challenges
- **Code Quality Analysis** — Correctness, efficiency, readability scoring

## 📋 Prerequisites

- **Node.js** 18+ 
- **MySQL** 8.0+
- **npm**

## ⚡ Quick Start

### 1. Clone & Install

```bash
cd e:\leetmax\backend
npm install
```

### 2. Setup MySQL Database

Create the database:
```sql
CREATE DATABASE leetmax;
```

### 3. Configure Environment

Edit `backend/.env` file:
```
PORT=3000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=leetmax
JWT_SECRET=your_secret_key
JUDGE0_API_URL=https://judge0-ce.p.sftcdn.net
```

### 4. Start the Server

```bash
cd backend
node server.js
```

The server will automatically:
- Connect to MySQL
- Create all tables if they don't exist
- Seed sample problems, categories, and achievements

### 5. Open in Browser

Navigate to: **http://localhost:3000**

## 🏗️ Project Structure

```
leetmax/
├── backend/
│   ├── server.js           # Express entry
│   ├── config/db.js        # MySQL pool
│   ├── middleware/auth.js   # JWT auth
│   ├── routes/             # API routes
│   │   ├── auth.js         # Register/Login/Profile
│   │   ├── problems.js     # CRUD + categories
│   │   ├── submissions.js  # Code execution
│   │   ├── leaderboard.js  # Rankings
│   │   ├── achievements.js # Gamification
│   │   ├── challenges.js   # Time attack/Debug/Story
│   │   ├── arena.js        # Multiplayer
│   │   └── portfolio.js    # PDF export
│   ├── services/
│   │   ├── judge0.js       # Judge0 API
│   │   ├── xp.js           # XP/Level system
│   │   └── codeAnalysis.js # Code analysis
│   └── schema.sql          # DB schema + seed data
├── frontend/
│   ├── index.html          # SPA shell
│   ├── css/styles.css      # Design system
│   └── js/                 # Page modules
│       ├── app.js          # Router
│       ├── api.js          # HTTP client
│       ├── auth.js         # Authentication
│       ├── editor.js       # Monaco Editor
│       ├── dashboard.js    # Dashboard
│       ├── problems.js     # Problem list
│       ├── solve.js        # Problem solver
│       ├── playground.js   # Free coding
│       ├── leaderboard.js  # Rankings
│       ├── profile.js      # User profile
│       ├── arena.js        # Multiplayer
│       ├── timeAttack.js   # Timed challenges
│       ├── debugMode.js    # Bug fixing
│       ├── visualization.js# Algorithm viz
│       ├── skillMap.js     # Learning path
│       ├── storyMode.js    # Story missions
│       ├── portfolio.js    # PDF export
│       └── themes.js       # Theme system
└── README.md
```

## 🎮 How to Use

1. **Register** — Create an account to track progress
2. **Solve Problems** — Browse by category/difficulty, write code in Monaco Editor, submit for evaluation
3. **Playground** — Write and run any code freely
4. **Time Attack** — Race against the clock
5. **Debug Mode** — Find and fix bugs
6. **Arena** — Battle other coders
7. **Story Mode** — Complete narrative missions
8. **Leaderboard** — Compete for top rank!

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register new user |
| POST | /api/auth/login | Login |
| GET | /api/auth/profile | Get profile |
| GET | /api/problems | List problems |
| GET | /api/problems/:id | Problem detail |
| POST | /api/submissions/run | Run code |
| POST | /api/submissions/submit | Submit solution |
| GET | /api/leaderboard | Global rankings |
| GET | /api/achievements | User achievements |
| GET | /api/challenges/time-attack | Random timed challenge |
| GET | /api/challenges/debug | Debug challenges |
| GET | /api/challenges/story | Story missions |
| POST | /api/arena/join | Join arena match |
| GET | /api/portfolio/export | Download PDF |

## 🎨 Themes

Switch themes via the 🎨 button:
- **Dark** — Default sleek dark theme
- **Light** — Clean light mode
- **Neon Hacker** — Cyberpunk green glow
- **Matrix** — Enter the Matrix
- **VS Code** — Classic IDE feel
