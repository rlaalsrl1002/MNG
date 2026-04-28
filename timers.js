import { MODES } from "./modes.js";
import { playSound } from "./sound.js";
import { gameState } from "./state.js";
import { ui } from "./ui.js";

export function clearPreviewTimers() {
  clearTimeout(gameState.previewTimer);
  clearTimeout(gameState.previewAutoTimer);
  clearInterval(gameState.previewCountdownTimer);
  gameState.previewTimer = null;
  gameState.previewAutoTimer = null;
  gameState.previewCountdownTimer = null;
}

export function startCountdownTimer(onTick, onDone) {
  // 3초 카운트다운 타이머를 공통 처리한다.
  let count = 3;
  onTick(count);
  playSound("beat");

  gameState.countdownTimer = window.setInterval(() => {
    count -= 1;

    if (count > 0) {
      onTick(count);
      playSound("beat");
      return;
    }

    window.clearInterval(gameState.countdownTimer);
    gameState.countdownTimer = null;
    onDone();
  }, 1000);
}

export function startTimeAttackTimer(onFinish) {
  // Time Attack은 전체 20초 타이머가 끝날 때까지 목표를 계속 낸다.
  stopTimers();
  const limit = MODES.timeAttack.timerMs;
  gameState.remainingMs = limit;
  gameState.hardDeadline = performance.now() + limit;
  gameState.beatTimer = setInterval(() => playSound("beat"), 700);

  const frame = () => {
    if (gameState.selectedMode !== "timeAttack" || gameState.phase === "result") return;

    gameState.remainingMs = Math.max(0, gameState.hardDeadline - performance.now());
    ui.timerFill.style.width = `${(gameState.remainingMs / limit) * 100}%`;
    ui.progressLabel.textContent = `Time ${Math.ceil(gameState.remainingMs / 1000)}s`;

    if (gameState.remainingMs <= 0) {
      onFinish();
      return;
    }

    gameState.hardFrame = requestAnimationFrame(frame);
  };

  gameState.hardFrame = requestAnimationFrame(frame);
}

export function startChallengeTimer(onMiss) {
  // Speed Combo는 목표별 제한 시간 안에 입력하지 않으면 life를 잃는다.
  stopTimers();
  gameState.hardDeadline = performance.now() + MODES.speedCombo.timerMs;
  gameState.beatTimer = setInterval(() => playSound("beat"), 520);

  const frame = () => {
    if (gameState.phase !== "playing" || gameState.selectedMode !== "speedCombo") return;
    const remain = Math.max(0, gameState.hardDeadline - performance.now());
    ui.timerFill.style.width = `${(remain / MODES.speedCombo.timerMs) * 100}%`;
    if (remain <= 0) {
      onMiss();
      return;
    }
    gameState.hardFrame = requestAnimationFrame(frame);
  };

  gameState.hardFrame = requestAnimationFrame(frame);
}

export function startFocusTimer(onTimeout) {
  // Focus Mode는 콤보가 높을수록 제한 시간이 줄어든다.
  stopFocusTimer();
  const base = MODES.focus.timerMs;
  const limit = Math.max(1100, base - gameState.combo * 140);
  gameState.focusDeadline = performance.now() + limit;

  const frame = () => {
    if (gameState.phase !== "focus") return;
    const remain = Math.max(0, gameState.focusDeadline - performance.now());
    ui.timerFill.style.width = `${(remain / limit) * 100}%`;

    if (remain <= 0) {
      onTimeout();
      return;
    }

    gameState.focusFrame = requestAnimationFrame(frame);
  };

  gameState.focusFrame = requestAnimationFrame(frame);
}

export function stopFocusTimer() {
  if (gameState.focusFrame) cancelAnimationFrame(gameState.focusFrame);
  gameState.focusFrame = null;
}

export function stopTimers() {
  // 라운드 전환 때 중복 타이머와 requestAnimationFrame을 정리한다.
  if (gameState.hardFrame) cancelAnimationFrame(gameState.hardFrame);
  gameState.hardFrame = null;
  stopFocusTimer();
  clearInterval(gameState.beatTimer);
  gameState.beatTimer = null;
  clearTimeout(gameState.practiceTimer);
  gameState.practiceTimer = null;
  clearInterval(gameState.countdownTimer);
  gameState.countdownTimer = null;
  clearPreviewTimers();
}
