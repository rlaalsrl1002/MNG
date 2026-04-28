export function calculateTimeAttackScore(gameState, accuracy) {
  // Time Attack 점수: 정답 수, 최고 콤보, 정확도 보너스를 합산한다.
  const correctScore = gameState.correct * 10;
  const comboScore = gameState.bestCombo * 5;
  const accuracyBonus = Math.round(accuracy);
  return correctScore + comboScore + accuracyBonus;
}

export function calculateSpeedComboScore(gameState) {
  // Speed Combo 점수: 총 정답, 최고 콤보, 남은 라이프를 기준으로 계산한다.
  return gameState.correct * 10 + gameState.bestCombo * 10 + Math.max(0, gameState.lives) * 20;
}

export function getAccuracy(gameState) {
  return gameState.attempts ? Math.round((gameState.correct / gameState.attempts) * 100) : 0;
}

export function getAverageReactionTime(gameState) {
  return gameState.reactionTimes.length
    ? Math.round(gameState.reactionTimes.reduce((sum, time) => sum + time, 0) / gameState.reactionTimes.length)
    : 0;
}

export function renderLives(gameState) {
  const filled = "♥".repeat(Math.max(0, gameState.lives));
  const empty = "♡".repeat(Math.max(0, 3 - gameState.lives));
  return `${filled}${empty}`;
}

export function createLeaderboardEntry(gameState, ui, accuracy, extra = {}) {
  // localStorage 리더보드에 저장할 데이터 형태를 한곳에서 만든다.
  return {
    name: ui.nameInput.value.trim() || "Player",
    mode: gameState.selectedMode,
    subMode: gameState.subMode,
    score: gameState.score,
    accuracy,
    maxCombo: gameState.bestCombo,
    correctCount: gameState.correct,
    survivalTime: extra.survivalTime,
    clearTime: extra.clearTime,
    date: new Date().toISOString()
  };
}
