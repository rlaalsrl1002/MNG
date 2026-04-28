import { getRuntimeMode } from "./modes.js";

export const gameState = {
  mode: "normal",
  subMode: "standard",
  selectedMode: "basic",
  runtimeMode: "basic",
  phase: "menu",
  sequence: [],
  results: [],
  currentIndex: 0,
  score: 0,
  combo: 0,
  bestCombo: 0,
  correct: 0,
  attempts: 0,
  stableGesture: "Unknown",
  gestureStable: false,
  handDetected: false,
  lastGesture: "Unknown",
  holdStart: 0,
  targetStart: 0,
  modeStart: 0,
  currentPlayer: null,
  muted: false,
  hardFrame: null,
  hardDeadline: 0,
  remainingMs: 0,
  beatTimer: null,
  practiceTimer: null,
  countdownTimer: null,
  previewTimer: null,
  previewAutoTimer: null,
  previewCountdownTimer: null,
  cameraReady: false,
  focusFrame: null,
  focusDeadline: 0,
  focusStart: 0,
  focusGraceUntil: 0,
  reactionTimes: [],
  lives: 3,
  leaderboardFilter: "all"
};

export function syncRuntimeMode() {
  gameState.runtimeMode = getRuntimeMode(gameState.mode, gameState.subMode);
  gameState.selectedMode = gameState.runtimeMode;
}

export function resetState(sequence) {
  // 새 라운드에 필요한 순수 게임 상태만 초기화한다.
  gameState.phase = "ready";
  gameState.sequence = sequence;
  gameState.results = Array.from({ length: gameState.sequence.length }, () => "waiting");
  gameState.currentIndex = 0;
  gameState.score = 0;
  gameState.combo = 0;
  gameState.bestCombo = 0;
  gameState.correct = 0;
  gameState.attempts = 0;
  gameState.stableGesture = "Unknown";
  gameState.gestureStable = false;
  gameState.lastGesture = "Unknown";
  gameState.holdStart = 0;
  gameState.modeStart = 0;
  gameState.remainingMs = 0;
  gameState.currentPlayer = null;
  gameState.focusStart = 0;
  gameState.focusGraceUntil = 0;
  gameState.reactionTimes = [];
  gameState.lives = 3;
}
