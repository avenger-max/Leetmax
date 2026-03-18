// XP and Level calculation service

const LEVEL_THRESHOLDS = [
  0, 50, 120, 220, 350, 520, 730, 1000, 1350, 1800,
  2400, 3100, 4000, 5100, 6500, 8200, 10200, 12800, 16000, 20000
];

const DIFFICULTY_XP = {
  'easy': 10,
  'medium': 30,
  'hard': 70
};

function calculateLevel(xp) {
  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (xp >= LEVEL_THRESHOLDS[i]) return i + 1;
  }
  return 1;
}

function getXPForDifficulty(difficulty) {
  return DIFFICULTY_XP[difficulty] || 10;
}

function getLevelProgress(xp) {
  const level = calculateLevel(xp);
  const currentThreshold = LEVEL_THRESHOLDS[level - 1] || 0;
  const nextThreshold = LEVEL_THRESHOLDS[level] || currentThreshold + 1000;
  const progress = ((xp - currentThreshold) / (nextThreshold - currentThreshold)) * 100;
  return {
    level,
    currentXP: xp,
    xpInLevel: xp - currentThreshold,
    xpForNextLevel: nextThreshold - currentThreshold,
    progress: Math.min(100, Math.max(0, progress)),
    nextLevelXP: nextThreshold
  };
}

function getStreakBonus(streak) {
  if (streak >= 30) return 2.0;
  if (streak >= 14) return 1.5;
  if (streak >= 7) return 1.3;
  if (streak >= 3) return 1.1;
  return 1.0;
}

function getTimeAttackBonus(timeTakenSeconds, timeLimitSeconds) {
  const ratio = timeTakenSeconds / timeLimitSeconds;
  if (ratio <= 0.25) return 2.0;
  if (ratio <= 0.5) return 1.5;
  if (ratio <= 0.75) return 1.2;
  return 1.0;
}

module.exports = {
  calculateLevel,
  getXPForDifficulty,
  getLevelProgress,
  getStreakBonus,
  getTimeAttackBonus,
  LEVEL_THRESHOLDS,
  DIFFICULTY_XP
};
