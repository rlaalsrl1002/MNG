import { topScores } from "./leaderboard.js";

export const $ = (selector) => document.querySelector(selector);
export const $$ = (selector) => [...document.querySelectorAll(selector)];

export const ui = {
  screens: {
    start: $("#startScreen"),
    game: $("#gameScreen"),
    result: $("#resultScreen")
  },
  nameInput: $("#nameInput"),
  video: $("#inputVideo"),
  canvas: $("#outputCanvas"),
  cameraStatus: $("#cameraStatus"),
  detectedLabel: $("#detectedLabel"),
  fingerStateLabel: $("#fingerStateLabel"),
  scoreLabel: $("#scoreLabel"),
  comboLabel: $("#comboLabel"),
  modeBadge: $("#modeBadge"),
  progressLabel: $("#progressLabel"),
  sequenceList: $("#sequenceList"),
  targetLabel: $("#targetLabel"),
  hintLabel: $("#hintLabel"),
  holdFill: $("#holdFill"),
  resultMessage: $("#resultMessage"),
  timerFill: $("#timerFill"),
  sideModeLabel: $("#sideModeLabel"),
  lifeCard: $("#lifeCard"),
  lifeLabel: $("#lifeLabel"),
  sideSequence: $("#sideSequence"),
  sideResult: $("#sideResult"),
  finalScoreLabel: $("#finalScoreLabel"),
  finalAccuracyLabel: $("#finalAccuracyLabel"),
  finalComboLabel: $("#finalComboLabel"),
  finalGradeLabel: $("#finalGradeLabel"),
  finalScore: $("#finalScore"),
  finalAccuracy: $("#finalAccuracy"),
  finalCombo: $("#finalCombo"),
  finalGrade: $("#finalGrade"),
  performanceMessage: $("#performanceMessage"),
  leaderboardList: $("#leaderboardList"),
  gameStartButton: $("#gameStartButton"),
  restartButton: $("#restartButton"),
  muteButton: $("#muteButton"),
  cameraFacingSelect: $("#cameraFacingSelect")
};

export function showScreen(name) {
  Object.values(ui.screens).forEach((screen) => screen.classList.remove("active"));
  ui.screens[name].classList.add("active");
}

export function renderSequence(gameState) {
  ui.sequenceList.innerHTML = "";
  ui.sideSequence.innerHTML = "";

  if (gameState.selectedMode === "focus") {
    const label = document.createElement("span");
    label.className = "focus-next-label";
    label.textContent = "Next";
    ui.sequenceList.appendChild(label);

    gameState.sequence.slice(1, 4).forEach((item) => {
      const main = document.createElement("div");
      main.className = "sequence-item focus-next-item";
      main.textContent = item;
      ui.sequenceList.appendChild(main);
    });
    return;
  }

  gameState.sequence.forEach((item, index) => {
    const className = [
      "sequence-item",
      gameState.results[index] === "done" ? "done" : "",
      gameState.results[index] === "wrong" ? "wrong" : "",
      index === gameState.currentIndex && ["playing", "practice", "basic", "focus"].includes(gameState.phase) ? "current" : ""
    ].join(" ");

    const main = document.createElement("div");
    main.className = className;
    main.textContent = item;
    ui.sequenceList.appendChild(main);

    const side = document.createElement("span");
    side.className = className;
    side.textContent = item;
    ui.sideSequence.appendChild(side);
  });
}

export function renderLeaderboard(filter, currentPlayer) {
  ui.leaderboardList.innerHTML = "";
  const scores = topScores(filter);
  if (!scores.length) {
    ui.leaderboardList.innerHTML = '<li class="empty-score">아직 기록이 없습니다.</li>';
    return;
  }

  const header = document.createElement("li");
  header.className = "dashboard-row dashboard-header";
  header.innerHTML = `
    <span>순위</span>
    <span>닉네임</span>
    <span>모드</span>
    <span>점수</span>
    <span>정확도</span>
    <span>콤보</span>
    <span>시간</span>
    <span>날짜</span>
  `;
  ui.leaderboardList.appendChild(header);

  scores.forEach((entry, index) => {
    const li = document.createElement("li");
    if (isCurrentPlayer(entry, currentPlayer)) {
      li.classList.add("current-player");
    }
    li.classList.add("dashboard-row");
    li.innerHTML = `
      <span class="rank">#${index + 1}</span>
      <strong class="player">${escapeHtml(entry.name)}</strong>
      <span>${modeLabel(entry)}</span>
      <span>${valueOrDash(entry.score)}</span>
      <span>${valueOrDash(entry.accuracy)}%</span>
      <span>${valueOrDash(entry.maxCombo)}</span>
      <span>${timeLabel(entry)}</span>
      <span>${formatDate(entry.date)}</span>
    `;
    ui.leaderboardList.appendChild(li);
  });
}

function isCurrentPlayer(entry, currentPlayer) {
  return (
    currentPlayer &&
    entry.name === currentPlayer.name &&
    entry.mode === currentPlayer.mode &&
    (entry.subMode || "") === (currentPlayer.subMode || "")
  );
}

function modeLabel(entry) {
  const labels = {
    practice: "Practice",
    basic: "Basic Spell",
    timeAttack: "Time Attack",
    speedCombo: "Speed Combo",
    focus: "Focus"
  };
  return labels[entry.mode] || entry.mode || "-";
}

function timeLabel(entry) {
  if (entry.mode === "focus") return formatMs(entry.survivalTime);
  if (entry.mode === "timeAttack") return formatMs(entry.clearTime);
  return entry.survivalTime || entry.clearTime ? formatMs(entry.survivalTime || entry.clearTime) : "-";
}

function formatMs(value) {
  return Number.isFinite(Number(value)) ? `${(Number(value) / 1000).toFixed(1)}s` : "-";
}

function valueOrDash(value) {
  return value === undefined || value === null || value === "" ? "-" : value;
}

function formatDate(date) {
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? "-" : parsed.toLocaleDateString("ko-KR");
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export function flashResult(kind) {
  document.body.classList.remove("pulse-correct", "shake-wrong", "flash-wrong");
  void document.body.offsetWidth;
  if (kind === "correct") {
    document.body.classList.add("pulse-correct");
  } else {
    document.body.classList.add("shake-wrong", "flash-wrong");
  }
}

export function animateCombo(combo = 0) {
  ui.comboLabel.classList.remove("combo-pop", "combo-hot", "combo-ultra");
  void ui.comboLabel.offsetWidth;
  ui.comboLabel.classList.add("combo-pop");
  if (combo >= 10) {
    ui.comboLabel.classList.add("combo-ultra");
  } else if (combo >= 5) {
    ui.comboLabel.classList.add("combo-hot");
  }
}
