import { LETTERS, PRACTICE_TARGETS } from "./gesture.js";

// 모드별 기본 설정을 한곳에서 관리한다.
export const MODES = {
  practice: { label: "Practice", length: 1, holdTime: 1200, multiplier: 0, theme: "practice" },
  basic: { label: "Basic Spell", length: 1, holdTime: 1100, multiplier: 0, theme: "easy" },
  timeAttack: { label: "Time Attack", length: 1, holdTime: 850, multiplier: 1, theme: "hard", timerMs: 20000 },
  speedCombo: { label: "Speed Combo", length: 1, holdTime: 650, multiplier: 1.5, theme: "hard", timerMs: 3000 },
  focus: { label: "Focus", length: 1, holdTime: 950, multiplier: 1, theme: "practice", timerMs: 6000 }
};

export const FOCUS_TARGETS = [...PRACTICE_TARGETS, ...LETTERS];

export function getRuntimeMode(mode, subMode) {
  // 새 mode/subMode 구조를 실제 실행 모드 이름으로 변환한다.
  if (mode === "normal" && subMode === "practice") return "practice";
  if (mode === "normal") return "basic";
  if (mode === "challenge" && subMode === "timeAttack") return "timeAttack";
  if (mode === "challenge" && subMode === "speedCombo") return "speedCombo";
  if (mode === "focus") return "focus";
  return "basic";
}

export function getModeLabel(gameState) {
  // UI에 표시할 한국어/영문 모드 이름을 반환한다.
  if (gameState.mode === "normal" && gameState.subMode === "practice") return "일반 연습";
  if (gameState.mode === "normal") return "일반 모드";
  if (gameState.mode === "challenge" && gameState.subMode === "timeAttack") return "Time Attack";
  if (gameState.mode === "challenge" && gameState.subMode === "speedCombo") return "Speed Combo";
  if (gameState.mode === "focus") return "집중력 훈련";
  return MODES[gameState.selectedMode].label;
}
