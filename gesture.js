export const LETTERS = ["G", "H", "I", "C", "M", "N"];
export const PRACTICE_TARGETS = ["Rock", "Paper", "Scissors"];

export const GESTURE_HINTS = {
  G: "☝ 2번 손가락 (검지)만 펴기",
  H: "✌ 2번 손가락 (검지) + 3번 손가락 (중지)",
  I: "🤙 5번 손가락 (새끼)만 펴기",
  C: "🖐 손 전체 펴기",
  M: "✊ 주먹",
  N: "↔ 1번 손가락 (엄지)만 펴기",
  Rock: "주먹",
  Paper: "손 전체 펴기",
  Scissors: "2번 손가락 (검지) + 3번 손가락 (중지)"
};

// 최근 5프레임을 다수결로 안정화한다. Unknown이 2프레임 이하이면 흔들림으로 보고 무시한다.
export function createGestureSmoother(size = 5) {
  const frames = [];
  let stableGesture = "Unknown";

  return {
    push(gesture) {
      frames.push(gesture);
      if (frames.length > size) frames.shift();

      const unknownCount = frames.filter((item) => item === "Unknown").length;
      const usableFrames = unknownCount <= 2 ? frames.filter((item) => item !== "Unknown") : frames;
      const counts = usableFrames.reduce((map, item) => {
        map[item] = (map[item] || 0) + 1;
        return map;
      }, {});
      const [winner, count = 0] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0] || ["Unknown", 0];

      if (winner !== "Unknown" && count >= 1) stableGesture = winner;
      if (unknownCount > 2 && winner === "Unknown") stableGesture = "Unknown";

      return {
        raw: gesture,
        stable: stableGesture,
        isStable: stableGesture !== "Unknown" && frames.length >= 1,
        frames: [...frames]
      };
    },
    reset() {
      frames.length = 0;
      stableGesture = "Unknown";
    }
  };
}

export function getFingerState(landmarks, handedness) {
  // MediaPipe 좌표는 y가 작을수록 화면 위쪽이다.
  const index = landmarks[8].y < landmarks[6].y - 0.025;
  const middle = landmarks[12].y < landmarks[10].y - 0.025;
  const ring = landmarks[16].y < landmarks[14].y - 0.025;
  const pinky = landmarks[20].y < landmarks[18].y - 0.025;
  const thumbTip = landmarks[4];
  const thumbIp = landmarks[3];
  const thumb =
    handedness === "Right" ? thumbTip.x < thumbIp.x - 0.025 : thumbTip.x > thumbIp.x + 0.025;

  return { thumb, index, middle, ring, pinky };
}

export function classifyGesture(fingers) {
  const { thumb, index, middle, ring, pinky } = fingers;
  const count = [thumb, index, middle, ring, pinky].filter(Boolean).length;
  const nonThumbCount = [index, middle, ring, pinky].filter(Boolean).length;

  if (!thumb && index && !middle && !ring && !pinky) return "G";
  if (!thumb && index && middle && nonThumbCount === 2) return "H";
  if (!thumb && !index && !middle && !ring && pinky) return "I";
  if (nonThumbCount >= 4 || count >= 4) return "C";
  if (count === 0) return "M";
  if (thumb && !index && !middle && !ring && !pinky) return "N";
  return "Unknown";
}

export function normalizeTarget(target) {
  if (target === "Rock") return "M";
  if (target === "Paper") return "C";
  if (target === "Scissors") return "H";
  return target;
}

export function formatFingerState(fingers) {
  return `T:${fingers.thumb ? "open" : "down"} I:${fingers.index ? "open" : "down"} M:${fingers.middle ? "open" : "down"} R:${fingers.ring ? "open" : "down"} P:${fingers.pinky ? "open" : "down"}`;
}
