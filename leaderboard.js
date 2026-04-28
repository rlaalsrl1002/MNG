const LEADERBOARD_KEY = "mng_leaderboard";

export function readLeaderboard() {
  try {
    return (JSON.parse(localStorage.getItem(LEADERBOARD_KEY)) || []).map(normalizeEntry);
  } catch {
    return [];
  }
}

// 같은 닉네임+모드+서브모드는 최고 기록만 유지하고 최대 50개까지만 저장한다.
export function saveBestScore(entry) {
  const board = readLeaderboard();
  const normalized = normalizeEntry(entry);
  const previous = board.find((item) => isSamePlayerMode(item, normalized));
  const isNewBest = !previous || compareEntries(normalized, previous, normalized.mode) < 0;

  if (isNewBest) {
    const next = board.filter((item) => !isSamePlayerMode(item, normalized));
    next.push(normalized);
    next.sort((a, b) => compareEntries(a, b, "all"));
    localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(next.slice(0, 50)));
  }

  return isNewBest;
}

export function topScores(filter = "all") {
  return readLeaderboard()
    .filter((entry) => matchesFilter(entry, filter))
    .sort((a, b) => compareEntries(a, b, filter))
    .slice(0, 50);
}

function normalizeEntry(entry) {
  // 예전 localStorage 기록에 새 필드가 없어도 화면이 깨지지 않도록 기본값을 보강한다.
  return {
    name: entry.name || "Player",
    mode: entry.mode || "unknown",
    subMode: entry.subMode || defaultSubMode(entry.mode),
    score: Number(entry.score) || 0,
    accuracy: Number(entry.accuracy) || 0,
    maxCombo: entry.maxCombo,
    correctCount: entry.correctCount,
    survivalTime: entry.survivalTime,
    clearTime: entry.clearTime,
    date: entry.date || new Date().toISOString()
  };
}

function isSamePlayerMode(a, b) {
  return a.name === b.name && a.mode === b.mode && (a.subMode || "") === (b.subMode || "");
}

function defaultSubMode(mode) {
  const defaults = {
    practice: "practice",
    basic: "standard",
    timeAttack: "timeAttack",
    speedCombo: "speedCombo",
    focus: "training"
  };
  return defaults[mode];
}

function matchesFilter(entry, filter) {
  if (filter === "all") return true;
  if (filter === "normal") return ["practice", "basic"].includes(entry.mode) || entry.mode === "normal";
  return entry.mode === filter || entry.subMode === filter;
}

function compareEntries(a, b, filter) {
  if (filter === "focus") {
    return desc(a.survivalTime, b.survivalTime) || desc(a.maxCombo, b.maxCombo) || desc(a.score, b.score);
  }

  if (filter === "timeAttack") {
    return desc(a.score, b.score) || asc(a.clearTime, b.clearTime) || desc(a.accuracy, b.accuracy);
  }

  if (filter === "speedCombo") {
    return desc(a.score, b.score) || desc(a.maxCombo, b.maxCombo) || desc(a.accuracy, b.accuracy);
  }

  return desc(a.score, b.score) || desc(a.accuracy, b.accuracy) || desc(a.maxCombo, b.maxCombo);
}

function desc(a, b) {
  return (Number(b) || 0) - (Number(a) || 0);
}

function asc(a, b) {
  const left = Number.isFinite(Number(a)) ? Number(a) : Number.POSITIVE_INFINITY;
  const right = Number.isFinite(Number(b)) ? Number(b) : Number.POSITIVE_INFINITY;
  return left - right;
}
