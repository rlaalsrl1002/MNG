import { gameState } from "./state.js";
import { ui } from "./ui.js";

export function playSound(type) {
  // 외부 음원 없이 Web Audio API로 비트와 판정 효과음을 만든다.
  if (gameState.muted) return;
  const ctx = gameState.audioContext || new (window.AudioContext || window.webkitAudioContext)();
  gameState.audioContext = ctx;
  ctx.resume();
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const frequencies = {
    correct: 720,
    wrong: 140,
    beat: 360,
    combo: 720 + gameState.combo * 45
  };
  osc.type = type === "wrong" ? "sawtooth" : "square";
  osc.frequency.setValueAtTime(frequencies[type] || 360, now);
  gain.gain.setValueAtTime(type === "beat" ? 0.035 : 0.06, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.1);
}

export function toggleMute() {
  // 전역 음소거 상태를 토글한다.
  gameState.muted = !gameState.muted;
  ui.muteButton.textContent = gameState.muted ? "🔇 Muted" : "🔊 Sound";
}
