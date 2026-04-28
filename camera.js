import { classifyGesture, formatFingerState, getFingerState } from "./gesture.js";

export function createCameraController({ video, canvas, status, onGesture, onHandDetected }) {
  const ctx = canvas.getContext("2d");
  const state = {
    camera: null,
    hands: null,
    lastProcess: 0,
    facingMode: "user"
  };

  async function start(facingMode = "user") {
    state.facingMode = facingMode;
    status.textContent = "Loading camera...";

    if (!state.hands) {
      state.hands = new Hands({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
      });
      state.hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.62,
        minTrackingConfidence: 0.55
      });
      state.hands.onResults(onResults);
    }

    try {
      state.camera = new Camera(video, {
        onFrame: async () => {
          const now = performance.now();
          if (now - state.lastProcess < 33) return;
          state.lastProcess = now;
          await state.hands.send({ image: video });
        },
        width: 960,
        height: 720,
        facingMode
      });
      await state.camera.start();
      status.textContent = "Camera live";
      return true;
    } catch (error) {
      status.textContent = "Camera blocked";
      onGesture({ gesture: "Unknown", stable: "Unknown", isStable: false, error });
      return false;
    }
  }

  function onResults(results) {
    resizeCanvas();
    draw(results);

    if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
      onHandDetected(false);
      onGesture({ gesture: "Unknown", stable: "Unknown", isStable: false, fingerText: "-" });
      return;
    }

    onHandDetected(true);
    const landmarks = results.multiHandLandmarks[0];
    const handedness = results.multiHandedness?.[0]?.label || "Right";
    const fingers = getFingerState(landmarks, handedness);
    onGesture({
      gesture: classifyGesture(fingers),
      fingerText: formatFingerState(fingers),
      landmarks
    });
  }

  function resizeCanvas() {
    const width = video.videoWidth || 960;
    const height = video.videoHeight || 720;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
  }

  function draw(results) {
    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(results.image, 0, 0, canvas.width, canvas.height);
    if (results.multiHandLandmarks) {
      results.multiHandLandmarks.forEach((landmarks) => {
        drawConnectors(ctx, landmarks, HAND_CONNECTIONS, { color: "#38bdf8", lineWidth: 4 });
        drawLandmarks(ctx, landmarks, { color: "#fb7185", lineWidth: 1, radius: 3 });
      });
    }
    ctx.restore();
  }

  return { start };
}
