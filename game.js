import { createCameraController } from "./camera.js";
import { createGestureSmoother, GESTURE_HINTS, LETTERS, normalizeTarget, PRACTICE_TARGETS } from "./gesture.js";
import { saveBestScore } from "./leaderboard.js";
import { FOCUS_TARGETS, getModeLabel, MODES } from "./modes.js";
import {
  calculateSpeedComboScore,
  calculateTimeAttackScore,
  createLeaderboardEntry,
  getAccuracy,
  getAverageReactionTime,
  getGradeResult,
  renderLives
} from "./scoring.js";
import { playSound, toggleMute } from "./sound.js";
import { gameState, resetState, syncRuntimeMode } from "./state.js";
import {
  clearPreviewTimers,
  startChallengeTimer,
  startCountdownTimer,
  startTimeAttackTimer,
  stopFocusTimer,
  stopTimers
} from "./timers.js";
import { $$, animateCombo, flashResult, renderLeaderboard, renderSequence, showScreen, ui } from "./ui.js";

export { gameState };

const FOCUS_TOTAL_MS = 20000;
const FOCUS_TARGET_TIMEOUT_MS = MODES.speedCombo.timerMs;
const focusNextDelay = 1200;
const focusGraceMs = 800;
const PRACTICE_NEXT_DELAY = 900;

const smoother = createGestureSmoother(5);
const camera = createCameraController({
  video: ui.video,
  canvas: ui.canvas,
  status: ui.cameraStatus,
  onGesture: handleCameraGesture,
  onHandDetected: (detected) => {
    gameState.handDetected = detected;
  }
});

const cameraCard = document.querySelector(".camera-card");
const originalCameraParent = cameraCard?.parentElement || null;
const originalCameraNextSibling = cameraCard?.nextElementSibling || null;

export function bindEvents() {
  // 버튼, 탭, 키보드 입력 등 게임 전체 이벤트를 한 곳에서 연결한다.
  const modePopup = document.querySelector("#modePopup");
  const popupTitle = document.querySelector("#popupTitle");
  const popupDescription = document.querySelector("#popupDescription");
  const popupOptions = document.querySelector("#popupOptions");
  const popupStartButton = document.querySelector("#popupStartButton");
  const closeModePopup = document.querySelector("#closeModePopup");

  const popupModeData = {
    normal: {
      title: "일반 모드",
      description: "처음 플레이하거나 손동작을 익히고 싶을 때 선택하세요.",
      options: [
        {
          title: "연습 모드",
          description: "Rock / Paper / Scissors를 점수 없이 계속 연습합니다.",
          mode: "normal",
          subMode: "practice"
        },
        {
          title: "Basic Spell",
          description: "M, N, G, H, C, I를 점수 없이 계속 연습합니다.",
          mode: "normal",
          subMode: "standard"
        }
      ]
    },
    challenge: {
      title: "도전 모드",
      description: "빠른 반응과 콤보로 기록에 도전하는 모드입니다.",
      options: [
        {
          title: "Time Attack",
          description: "20초 동안 가능한 많은 목표를 맞춥니다.",
          mode: "challenge",
          subMode: "timeAttack"
        },
        {
          title: "Speed Combo",
          description: "라이프 3개로 무한 시퀀스와 콤보 기록에 도전합니다.",
          mode: "challenge",
          subMode: "speedCombo"
        }
      ]
    },
    focus: {
      title: "집중력 훈련 모드",
      description: "실수 없이 얼마나 오래 집중할 수 있는지 측정합니다.",
      options: [
        {
          title: "Focus Training",
          description: "단일 목표를 계속 맞춥니다. 틀리거나 시간 초과하면 즉시 종료됩니다.",
          mode: "focus",
          subMode: "training"
        }
      ]
    }
  };

  function applyModeSelection(option) {
    gameState.mode = option.mode;
    gameState.subMode = option.subMode;
    syncRuntimeMode();

    localStorage.setItem(
      "mng_last_mode",
      JSON.stringify({ mode: gameState.mode, subMode: gameState.subMode })
    );
  }

  function closePopup() {
    if (!modePopup) return;
    modePopup.classList.remove("active");
    modePopup.setAttribute("aria-hidden", "true");
  }

  function openModePopup(modeName) {
    if (!modePopup || !popupTitle || !popupDescription || !popupOptions) return;

    const data = popupModeData[modeName];
    if (!data) return;

    popupTitle.textContent = data.title;
    popupDescription.textContent = data.description;
    popupOptions.innerHTML = "";

    data.options.forEach((option, index) => {
      const button = document.createElement("button");
      button.className = `popup-option ${index === 0 ? "selected" : ""}`;
      button.type = "button";
      button.dataset.mode = option.mode;
      button.dataset.subMode = option.subMode;
      button.innerHTML = `
        <strong>${option.title}</strong>
        <span>${option.description}</span>
      `;

      button.addEventListener("click", () => {
        popupOptions.querySelectorAll(".popup-option").forEach((item) => item.classList.remove("selected"));
        button.classList.add("selected");
        applyModeSelection(option);
      });

      popupOptions.appendChild(button);

      if (index === 0) {
        applyModeSelection(option);
      }
    });

    modePopup.classList.add("active");
    modePopup.setAttribute("aria-hidden", "false");
  }

  $$("[data-open-mode]").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelector("[data-open-mode].selected")?.classList.remove("selected");
      button.classList.add("selected");
      openModePopup(button.dataset.openMode);
    });
  });

  closeModePopup?.addEventListener("click", closePopup);

  popupStartButton?.addEventListener("click", () => {
    closePopup();
    showGamePreview();
  });

  document.querySelector("#startButton")?.addEventListener("click", showGamePreview);
  document.querySelector("#previewStartButton")?.addEventListener("click", () => {
    clearPreviewTimers();
    startPreviewCountdown();
  });

  document.querySelector("#gameStartButton")?.addEventListener("click", () => {
    clearPreviewTimers();
    runStartCountdown();
  });
  document.querySelector("#restartButton")?.addEventListener("click", runStartCountdown);
  document.querySelector("#retryButton")?.addEventListener("click", runStartCountdown);
  document.querySelector("#menuButton")?.addEventListener("click", showStart);
  document.querySelector("#changeModeButton")?.addEventListener("click", showStart);
  document
    .querySelector("#leaderboardButton")
    ?.addEventListener("click", () => renderLeaderboard(gameState.leaderboardFilter, gameState.currentPlayer));
  document.querySelector("#howButton")?.addEventListener("click", () => {
    document.querySelector("#howOverlay")?.classList.add("active");
  });
  document.querySelector("#closeHowButton")?.addEventListener("click", () => {
    document.querySelector("#howOverlay")?.classList.remove("active");
  });
  ui.muteButton?.addEventListener("click", toggleMute);
  ui.cameraFacingSelect?.addEventListener("change", async () => {
    gameState.cameraReady = await camera.start(ui.cameraFacingSelect.value);
  });

  $$(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      gameState.leaderboardFilter = tab.dataset.filter;
      $$(".tab").forEach((item) => item.classList.remove("active"));
      tab.classList.add("active");
      renderLeaderboard(gameState.leaderboardFilter, gameState.currentPlayer);
    });
  });

  document.addEventListener("keydown", handleKeyboardInput);
}

async function runStartCountdown() {
  // 손 인식 체크로 시작을 막지 않고, 3초 카운트다운 뒤 바로 게임을 시작한다.
  clearPreviewTimers();
  resetRound();
  gameState.phase = "countdown";
  showScreen("game");
  ui.gameStartButton.style.display = "none";
  ui.restartButton.style.display = "none";
  ui.resultMessage.textContent = "3초 뒤 목표가 표시됩니다.";
  ui.resultMessage.className = "result-message";
  ui.hintLabel.textContent = "카운트다운 중에는 손동작이 판정되지 않습니다.";

  if (!gameState.cameraReady) {
    gameState.cameraReady = await camera.start(ui.cameraFacingSelect.value);
  }

  if (!gameState.cameraReady) {
    ui.resultMessage.textContent = "카메라 권한이 필요합니다. 권한을 허용한 뒤 다시 시작해주세요.";
    ui.resultMessage.className = "result-message wrong";
    ui.gameStartButton.style.display = "";
    return;
  }

  startCountdownTimer(
    (count) => {
      ui.targetLabel.textContent = count;
      ui.progressLabel.textContent = "Ready";
    },
    () => {
      ui.targetLabel.textContent = "Go!";
      playSound("beat");
      window.setTimeout(startGame, 350);
    }
  );
}

async function showGamePreview() {
  // 모드 선택 후 게임 화면 대신 투명 카메라 준비 오버레이를 먼저 보여준다.
  syncRuntimeMode();
  resetRound();
  gameState.phase = "ready";
  ui.targetLabel.textContent = "Ready";
  ui.hintLabel.textContent = "Game Start를 누르면 3초 뒤 시작합니다.";
  ui.progressLabel.textContent = "Ready";
  ui.resultMessage.textContent = "아직 게임이 시작되지 않았습니다.";
  ui.resultMessage.className = "result-message";
  ui.sideResult.textContent = "---";
  ui.gameStartButton.style.display = "";
  ui.restartButton.style.display = "none";
  updateHud();
  openCameraPreviewOverlay();

  if (gameState.mode === "focus") {
    ui.targetLabel.textContent = "Focus";
    ui.hintLabel.textContent = "틀리거나 제한 시간이 지나면 즉시 종료됩니다.";
    ui.resultMessage.textContent = "단일 목표 반복 서바이벌 모드입니다.";
  }

  gameState.cameraReady = await camera.start(ui.cameraFacingSelect.value);

  if (gameState.cameraReady) {
    const previewMessage = document.querySelector("#previewMessage");
    if (previewMessage) {
      previewMessage.textContent = "카메라가 준비되었습니다. Game Start를 누르거나 15초 후 자동 시작됩니다.";
    }
    ui.resultMessage.textContent = "카메라가 준비되었습니다. Game Start를 누르거나 15초 후 자동 시작됩니다.";
    ui.resultMessage.className = "result-message";
    gameState.previewAutoTimer = window.setTimeout(startPreviewCountdown, 15000);
  } else {
    const previewMessage = document.querySelector("#previewMessage");
    if (previewMessage) {
      previewMessage.textContent = "카메라 권한이 필요합니다. 권한을 허용한 뒤 다시 시도해주세요.";
    }
    ui.resultMessage.textContent = "카메라 권한이 필요합니다. 권한을 허용한 뒤 다시 시도해주세요.";
    ui.resultMessage.className = "result-message wrong";
  }
}

function openCameraPreviewOverlay() {
  const overlay = document.querySelector("#cameraPreviewOverlay");
  const mount = document.querySelector("#previewCameraMount");
  const countdown = document.querySelector("#previewCountdown");
  const previewMessage = document.querySelector("#previewMessage");

  if (countdown) countdown.textContent = "";
  if (previewMessage) {
    previewMessage.textContent = "카메라를 준비하는 중입니다...";
  }
  if (mount && cameraCard) {
    mount.appendChild(cameraCard);
  }
  if (overlay) {
    overlay.classList.add("active");
    overlay.setAttribute("aria-hidden", "false");
  }
}

function closeCameraPreviewOverlay() {
  const overlay = document.querySelector("#cameraPreviewOverlay");
  const countdown = document.querySelector("#previewCountdown");

  if (countdown) countdown.textContent = "";
  if (originalCameraParent && cameraCard) {
    originalCameraParent.insertBefore(cameraCard, originalCameraNextSibling);
  }
  if (overlay) {
    overlay.classList.remove("active");
    overlay.setAttribute("aria-hidden", "true");
  }
}

function startPreviewCountdown() {
  clearPreviewTimers();

  const countdown = document.querySelector("#previewCountdown");
  const previewMessage = document.querySelector("#previewMessage");
  let count = 3;

  if (countdown) countdown.textContent = count;
  if (previewMessage) previewMessage.textContent = "곧 게임이 시작됩니다.";
  playSound("beat");

  gameState.previewCountdownTimer = window.setInterval(() => {
    count -= 1;

    if (count > 0) {
      if (countdown) countdown.textContent = count;
      playSound("beat");
      return;
    }

    clearPreviewTimers();
    if (countdown) countdown.textContent = "Go!";
    playSound("beat");
    window.setTimeout(() => {
      closeCameraPreviewOverlay();
      showScreen("game");
      startGame();
    }, 350);
  }, 1000);
}

function startGame() {
  // 3초 카운트다운이 끝난 뒤 실제 모드별 게임 루프를 시작한다.
  syncRuntimeMode();
  showScreen("game");
  ui.gameStartButton.style.display = "none";
  ui.restartButton.style.display = "";
  if (gameState.selectedMode === "focus") startFocusMode();
  else if (gameState.selectedMode === "practice") nextPracticeTarget();
  else if (gameState.selectedMode === "basic") nextBasicTarget();
  else startSequence();
  updateHud();
}

function resetRound() {
  // 새 라운드에 필요한 점수, 콤보, 시퀀스, 판정 상태를 초기화한다.
  syncRuntimeMode();
  stopTimers();
  smoother.reset();
  resetState(makeSequence(gameState.selectedMode));
  ui.resultMessage.textContent = "손동작을 카메라에 보여주세요.";
  ui.resultMessage.className = "result-message";
  ui.sideResult.textContent = "---";
  ui.holdFill.style.width = "0%";
  ui.timerFill.style.width = "100%";
}

function makeSequence(mode) {
  // 모드별 목표 묶음을 만든다. 무한 모드는 한 개씩 새 목표를 다시 만든다.
  if (mode === "practice") return [...PRACTICE_TARGETS];
  if (mode === "basic") return [randomItem(LETTERS)];
  if (mode === "focus") return [randomItem(FOCUS_TARGETS)];
  if (mode === "timeAttack") return [randomItem(LETTERS)];
  if (mode === "speedCombo") return [randomItem(LETTERS)];
  return Array.from({ length: MODES[mode].length }, () => randomItem(LETTERS));
}

function startFocusMode() {
  // Focus Mode는 20초 동안 빠르게 목표를 갱신하며 한 번의 실수도 허용하지 않는다.
  stopFocusTimer();
  gameState.phase = "focus";
  gameState.focusStart = performance.now();
  gameState.focusDeadline = gameState.focusStart + FOCUS_TOTAL_MS;
  gameState.remainingMs = FOCUS_TOTAL_MS;
  gameState.sequence = makeFocusQueue();
  gameState.results = Array.from({ length: gameState.sequence.length }, () => "waiting");
  gameState.currentIndex = 0;
  setTarget(gameState.sequence[0]);
  startFocusRoundTimer();
  playSound("beat");
}

function nextFocusTarget() {
  if (gameState.selectedMode !== "focus" || gameState.phase === "result") return;

  gameState.phase = "focus";
  gameState.sequence.shift();
  gameState.sequence.push(randomItem(FOCUS_TARGETS));
  gameState.results = Array.from({ length: gameState.sequence.length }, () => "waiting");
  gameState.currentIndex = 0;
  setTarget(gameState.sequence[0]);
}

function makeFocusQueue() {
  // 현재 목표 1개와 다음 예정 목표 3개를 항상 유지한다.
  return Array.from({ length: 4 }, () => randomItem(FOCUS_TARGETS));
}

function startFocusRoundTimer() {
  // Focus Mode의 총 20초 생존 시간과 목표별 시간 초과를 함께 감시한다.
  const frame = () => {
    if (gameState.selectedMode !== "focus" || gameState.phase === "result") return;

    const now = performance.now();
    gameState.remainingMs = Math.max(0, gameState.focusDeadline - now);
    ui.timerFill.style.width = `${(gameState.remainingMs / FOCUS_TOTAL_MS) * 100}%`;
    ui.progressLabel.textContent = `Time ${Math.ceil(gameState.remainingMs / 1000)}s`;

    if (gameState.remainingMs <= 0) {
      finishFocusMode("완료");
      return;
    }

    if (gameState.phase === "focus" && now - gameState.targetStart > FOCUS_TARGET_TIMEOUT_MS) {
      finishFocusMode("시간 초과");
      return;
    }

    gameState.focusFrame = requestAnimationFrame(frame);
  };

  gameState.focusFrame = requestAnimationFrame(frame);
}

function startSequence() {
  // 도전 모드는 첫 목표를 표시하고 필요한 타이머를 함께 시작한다.
  gameState.phase = "playing";
  gameState.modeStart = performance.now();
  if (gameState.selectedMode === "timeAttack") {
    gameState.remainingMs = MODES.timeAttack.timerMs;
  }
  setTarget(gameState.sequence[gameState.currentIndex]);
  playSound("beat");
  if (gameState.selectedMode === "timeAttack") startTimeAttackTimer(finishRound);
  if (gameState.selectedMode === "speedCombo") startChallengeTimer(() => judgeCurrent("Miss"));
}

function nextPracticeTarget() {
  // Practice는 점수 없이 Rock/Paper/Scissors를 무제한 연습하는 모드다.
  clearTimeout(gameState.practiceTimer);
  gameState.phase = "practice";
  const target = randomItem(PRACTICE_TARGETS);
  gameState.sequence = PRACTICE_TARGETS;
  gameState.currentIndex = PRACTICE_TARGETS.indexOf(target);
  setTarget(target);
}

function nextBasicTarget() {
  // Basic Spell은 점수 없이 M/N/G/H/C/I를 무제한 연습하는 모드다.
  clearTimeout(gameState.practiceTimer);
  gameState.phase = "basic";
  gameState.sequence = [randomItem(LETTERS)];
  gameState.results = ["waiting"];
  gameState.currentIndex = 0;
  setTarget(gameState.sequence[0]);
}

function setTarget(target) {
  // 현재 목표 문자와 힌트, hold 진행 바를 새 목표 기준으로 갱신한다.
  gameState.lastGesture = "Unknown";
  gameState.holdStart = 0;
  gameState.targetStart = performance.now();
  ui.targetLabel.textContent = target;
  ui.hintLabel.textContent = GESTURE_HINTS[target] || "";
  ui.holdFill.style.width = "0%";
  updateHud();
}

function handleCameraGesture(payload) {
  // 카메라에서 들어온 raw gesture를 smoothing한 뒤 안정 상태일 때만 판정에 사용한다.
  if (payload.error) {
    ui.resultMessage.textContent = "카메라 권한이 필요합니다. 브라우저 설정에서 카메라를 허용해주세요.";
    ui.resultMessage.className = "result-message wrong";
    return;
  }

  const smoothed = smoother.push(payload.gesture);
  gameState.stableGesture = smoothed.stable;
  gameState.gestureStable = smoothed.isStable;
  ui.fingerStateLabel.textContent = payload.fingerText || "-";

  if (["practice", "basic", "playing", "focus"].includes(gameState.phase)) updateHoldJudgement();
  updateTimeoutMiss();
  updateHud();
}

function handleKeyboardInput(event) {
  // 테스트와 접근성을 위해 키보드 입력도 손동작과 동일한 입력으로 처리한다.
  const key = event.key.toUpperCase();
  const map = { R: "M", P: "C", S: "H", G: "G", H: "H", I: "I", C: "C", M: "M", N: "N" };
  if (!map[key]) return;
  gameState.stableGesture = map[key];
  gameState.gestureStable = true;
  updateHoldJudgement(true);
  updateHud();
}

function updateHoldJudgement(fromKeyboard = false) {
  // 같은 stable gesture가 holdTime 동안 유지되면 Perfect/Good/Miss 판정을 수행한다.
  const target = ui.targetLabel.textContent;
  const expected = normalizeTarget(target);
  const detected = gameState.stableGesture;
  const mode = MODES[gameState.selectedMode];
  const now = performance.now();

  if (!gameState.gestureStable && !fromKeyboard) return;

  if (detected !== gameState.lastGesture) {
    gameState.lastGesture = detected;
    gameState.holdStart = now;
  }

  const isCorrect = detected === expected;
  const isKnownWrong = detected !== "Unknown" && !isCorrect;
  const isFocusGracePeriod = gameState.selectedMode === "focus" && now - gameState.targetStart < focusGraceMs;
  const elapsed = isCorrect || isKnownWrong ? now - gameState.holdStart : 0;
  ui.holdFill.style.width = `${Math.min(100, Math.round((elapsed / mode.holdTime) * 100))}%`;

  if (isCorrect && elapsed >= mode.holdTime) {
    if (gameState.selectedMode === "focus") {
      judgeFocusCorrect(elapsed);
    } else if (gameState.selectedMode === "practice") {
      judgePracticeCorrect(nextPracticeTarget);
    } else if (gameState.selectedMode === "basic") {
      judgePracticeCorrect(nextBasicTarget);
    } else {
      judgeCurrent(getHoldRank(elapsed, mode.holdTime));
    }
  } else if (isKnownWrong && gameState.selectedMode === "focus" && !isFocusGracePeriod) {
    finishFocusMode("틀렸습니다.");
  } else if (isKnownWrong && ["practice", "basic"].includes(gameState.selectedMode)) {
    ui.resultMessage.textContent = "Try Again";
    ui.resultMessage.className = "result-message wrong";
  } else if (isKnownWrong && gameState.selectedMode !== "practice" && elapsed >= mode.holdTime) {
    judgeCurrent("Miss");
  }
}

function judgePracticeCorrect(nextTarget) {
  // 일반 연습 모드는 점수/콤보 없이 맞으면 다음 목표, 틀리면 Try Again만 보여준다.
  clearTimeout(gameState.practiceTimer);
  ui.resultMessage.textContent = "Correct!";
  ui.resultMessage.className = "result-message correct";
  flashResult("correct");
  playSound("correct");
  gameState.phase = "pause";
  setTimeout(nextTarget, PRACTICE_NEXT_DELAY);
}

function updateTimeoutMiss() {
  // 입력이 너무 오래 불안정하면 게임이 멈추지 않도록 Miss 처리한다.
  if (gameState.phase !== "playing") return;
  if (gameState.selectedMode === "speedCombo") return;
  const mode = MODES[gameState.selectedMode];
  if (performance.now() - gameState.targetStart > mode.holdTime + 1800 && !gameState.gestureStable) {
    judgeCurrent("Miss");
  }
}

function judgeFocusCorrect(elapsed) {
  // Focus Mode 정답: 반응 시간을 기록하고 콤보에 따라 다음 제한 시간을 더 짧게 만든다.
  if (gameState.phase !== "focus") return;

  gameState.attempts += 1;
  gameState.correct += 1;
  gameState.combo += 1;
  gameState.bestCombo = Math.max(gameState.bestCombo, gameState.combo);
  gameState.score += 10 + gameState.combo * 2;
  gameState.reactionTimes.push(performance.now() - gameState.targetStart);
  gameState.results[0] = "done";
  ui.resultMessage.textContent = "Correct!";
  ui.resultMessage.className = "result-message correct";
  ui.sideResult.textContent = "Correct!";
  flashResult("correct");
  animateCombo(gameState.combo);
  playSound(gameState.combo >= 3 ? "combo" : "correct");
  gameState.phase = "pause";
  updateHud();

  setTimeout(nextFocusTarget, focusNextDelay);
}

function finishFocusMode(reason) {
  // Focus Mode 종료: 실패 또는 20초 생존 완료 결과를 표시한다.
  if (!["focus", "pause"].includes(gameState.phase)) return;

  stopFocusTimer();
  gameState.phase = "result";
  gameState.attempts += reason === "완료" ? 0 : 1;
  gameState.combo = 0;
  ui.resultMessage.textContent = reason;
  ui.resultMessage.className = reason === "완료" ? "result-message correct" : "result-message wrong";
  ui.sideResult.textContent = reason;
  flashResult(reason === "완료" ? "correct" : "wrong");
  playSound(reason === "완료" ? "correct" : "wrong");
  showFocusResult(reason);
}

function getHoldRank(elapsed, holdTime) {
  // 목표 유지 시간이 충분하면 성공으로 보고, 유지 시간이 길수록 Perfect에 가깝게 처리한다.
  const extra = Math.abs(elapsed - holdTime) / 1000;
  if (extra <= 0.25) return "Perfect";
  return "Good";
}

function judgeCurrent(rank) {
  // 현재 칸의 판정 결과를 점수, 콤보, UI, 사운드에 반영한다.
  if (gameState.phase !== "playing") return;

  const correct = rank !== "Miss";
  gameState.attempts += 1;
  gameState.results[gameState.currentIndex] = correct ? "done" : "wrong";

  if (correct) {
    gameState.combo += 1;
    gameState.bestCombo = Math.max(gameState.bestCombo, gameState.combo);
    gameState.correct += 1;
    if (gameState.selectedMode === "timeAttack") {
      gameState.reactionTimes.push(performance.now() - gameState.targetStart);
      gameState.score = calculateTimeAttackScore(gameState, getAccuracy(gameState));
    }
    if (gameState.selectedMode === "speedCombo") {
      gameState.score = calculateSpeedComboScore(gameState);
    }
    ui.resultMessage.textContent = `${rank}!`;
    ui.resultMessage.className = "result-message correct";
    ui.sideResult.textContent = `${rank}!`;
    flashResult("correct");
    animateCombo(gameState.combo);
    playSound(gameState.combo >= 3 ? "combo" : "correct");
  } else {
    gameState.combo = 0;
    if (gameState.selectedMode === "speedCombo") {
      gameState.lives -= 1;
      gameState.score = calculateSpeedComboScore(gameState);
    }
    if (gameState.selectedMode === "timeAttack") {
      gameState.score = calculateTimeAttackScore(gameState, getAccuracy(gameState));
    }
    ui.resultMessage.textContent = "Miss";
    ui.resultMessage.className = "result-message wrong";
    ui.sideResult.textContent = "Miss";
    flashResult("wrong");
    playSound("wrong");
  }

  if (gameState.selectedMode === "timeAttack") {
    gameState.phase = "pause";
    setTimeout(nextTimeAttackTarget, 120);
    updateHud();
    return;
  }

  stopTimers();
  if (gameState.selectedMode === "speedCombo") {
    if (gameState.lives <= 0) {
      gameState.phase = "pause";
      setTimeout(finishRound, 550);
    } else {
      gameState.phase = "pause";
      setTimeout(nextSpeedComboTarget, 520);
    }
    updateHud();
    return;
  }

  gameState.currentIndex += 1;
  if (gameState.currentIndex >= gameState.sequence.length) {
    gameState.phase = "pause";
    setTimeout(finishRound, 550);
  } else {
    gameState.phase = "pause";
    setTimeout(() => {
      gameState.phase = "playing";
      setTarget(gameState.sequence[gameState.currentIndex]);
      playSound("beat");
    }, 520);
  }
  updateHud();
}

function nextTimeAttackTarget() {
  // Time Attack은 20초 동안 단일 목표를 계속 갱신한다.
  if (gameState.selectedMode !== "timeAttack" || gameState.phase === "result") return;

  gameState.phase = "playing";
  gameState.sequence = [randomItem(LETTERS)];
  gameState.results = ["waiting"];
  gameState.currentIndex = 0;
  setTarget(gameState.sequence[0]);
  playSound("beat");
}

function nextSpeedComboTarget() {
  // Speed Combo는 라이프가 남아 있는 동안 무한히 새 목표를 만든다.
  gameState.phase = "playing";
  gameState.sequence = [randomItem(LETTERS)];
  gameState.results = ["waiting"];
  gameState.currentIndex = 0;
  setTarget(gameState.sequence[0]);
  playSound("beat");
  startChallengeTimer(() => judgeCurrent("Miss"));
}

function finishRound() {
  // 라운드 결과를 계산하고 리더보드에 최고 기록을 저장한다.
  if (gameState.selectedMode === "focus") {
    showFocusResult("완료");
    return;
  }

  stopTimers();
  gameState.phase = "result";
  const accuracy = getAccuracy(gameState);

  if (gameState.selectedMode === "timeAttack") {
    const averageReaction = getAverageReactionTime(gameState);
    gameState.score = calculateTimeAttackScore(gameState, accuracy);
    ui.finalScoreLabel.textContent = "최종 점수";
    ui.finalAccuracyLabel.textContent = "정확도";
    ui.finalComboLabel.textContent = "최고 콤보";
    ui.finalScore.textContent = gameState.score;
    ui.finalAccuracy.textContent = `${accuracy}%`;
    ui.finalCombo.textContent = gameState.bestCombo;
    ui.performanceMessage.textContent = `20초 완료 · 정답 ${gameState.correct}개 · 평균 반응 ${averageReaction ? `${averageReaction}ms` : "-"}`;
  } else if (gameState.selectedMode === "speedCombo") {
    gameState.score = calculateSpeedComboScore(gameState);
    ui.finalScoreLabel.textContent = "최종 점수";
    ui.finalAccuracyLabel.textContent = "남은 Life";
    ui.finalComboLabel.textContent = "최고 콤보";
    ui.finalScore.textContent = gameState.score;
    ui.finalAccuracy.textContent = renderLives(gameState);
    ui.finalCombo.textContent = gameState.bestCombo;
    ui.performanceMessage.textContent = `총 정답 ${gameState.correct}개`;
  } else {
    ui.finalScoreLabel.textContent = "최종 점수";
    ui.finalAccuracyLabel.textContent = "정확도";
    ui.finalComboLabel.textContent = "최고 콤보";
    ui.finalScore.textContent = gameState.score;
    ui.finalAccuracy.textContent = `${accuracy}%`;
    ui.finalCombo.textContent = gameState.bestCombo;
    ui.performanceMessage.textContent =
      gameState.bestCombo >= 3 ? `${gameState.bestCombo}연속 정답!` : accuracy >= 70 ? "좋은 리듬이에요!" : "아쉽게도 틀렸어요";
  }

  if (["timeAttack", "speedCombo"].includes(gameState.selectedMode)) {
    const entry = createLeaderboardEntry(gameState, ui, accuracy, {
      clearTime: gameState.selectedMode === "timeAttack" ? performance.now() - gameState.modeStart : undefined
    });
    gameState.currentPlayer = { name: entry.name, mode: entry.mode, subMode: entry.subMode };
    if (saveBestScore(entry)) ui.performanceMessage.textContent += " NEW BEST SCORE!";
  }

  applyGradeResult();
  renderLeaderboard(gameState.leaderboardFilter, gameState.currentPlayer);
  showScreen("result");
}

function showFocusResult(reason) {
  const survivalMs = Math.min(FOCUS_TOTAL_MS, Math.max(0, performance.now() - gameState.focusStart));
  const accuracy = gameState.attempts ? getAccuracy(gameState) : 100;

  ui.finalScoreLabel.textContent = "Survival Time";
  ui.finalAccuracyLabel.textContent = "Correct Count";
  ui.finalComboLabel.textContent = "Max Combo";
  ui.finalScore.textContent = `${(survivalMs / 1000).toFixed(1)}s`;
  ui.finalAccuracy.textContent = gameState.correct;
  ui.finalCombo.textContent = gameState.bestCombo;
  ui.performanceMessage.textContent = `${reason} · Accuracy ${accuracy}%`;
  const entry = createLeaderboardEntry(gameState, ui, accuracy, { survivalTime: survivalMs });
  gameState.currentPlayer = { name: entry.name, mode: entry.mode, subMode: entry.subMode };
  if (saveBestScore(entry)) ui.performanceMessage.textContent += " NEW BEST SCORE!";
  applyGradeResult();
  renderLeaderboard(gameState.leaderboardFilter, gameState.currentPlayer);
  showScreen("result");
}

function applyGradeResult() {
  const grade = getGradeResult(gameState.score);
  ui.finalGradeLabel.textContent = "이번 결과";
  ui.finalGrade.textContent = `${grade.grade}등급`;
  ui.performanceMessage.textContent += ` · ${grade.encouragement}`;
}

function updateHud() {
  // 점수/콤보/현재 모드/시퀀스 등 화면에 보이는 상태를 최신화한다.
  const mode = MODES[gameState.selectedMode];
  ui.detectedLabel.textContent =
    gameState.selectedMode === "practice" ? toPracticeGesture(gameState.stableGesture) : gameState.stableGesture;
  ui.scoreLabel.textContent = ["practice", "basic"].includes(gameState.selectedMode) ? "-" : gameState.score;
  ui.comboLabel.textContent = gameState.combo;
  ui.modeBadge.textContent = getModeLabel(gameState);
  ui.modeBadge.className = `mode-badge ${mode.theme}`;
  ui.sideModeLabel.textContent = getModeLabel(gameState);
  if (ui.lifeCard && ui.lifeLabel) {
    ui.lifeCard.style.display = gameState.selectedMode === "speedCombo" ? "" : "none";
    ui.lifeLabel.textContent = `Life: ${renderLives(gameState)}`;
  }
  ui.progressLabel.textContent =
    gameState.phase === "ready" || gameState.phase === "countdown"
      ? "Ready"
      : ["practice", "basic"].includes(gameState.selectedMode)
        ? "1 / ∞"
        : gameState.selectedMode === "timeAttack"
          ? `Time ${Math.ceil(gameState.remainingMs / 1000)}s`
          : gameState.selectedMode === "speedCombo"
            ? "∞"
            : `${Math.min(gameState.currentIndex + 1, gameState.sequence.length)}/${gameState.sequence.length}`;
  renderSequence(gameState);
}

function toPracticeGesture(gesture) {
  if (gesture === "M") return "Rock";
  if (gesture === "C") return "Paper";
  if (gesture === "H") return "Scissors";
  return gesture;
}

function showStart() {
  // 진행 중인 타이머를 정리하고 시작 화면으로 돌아간다.
  stopTimers();
  gameState.phase = "menu";
  ui.gameStartButton.style.display = "";
  ui.restartButton.style.display = "";
  showScreen("start");
}

function randomItem(items) {
  return items[Math.floor(Math.random() * items.length)];
}
