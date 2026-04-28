import { bindEvents, gameState } from "./game.js";
import { renderLeaderboard } from "./ui.js";

// 앱 진입점: 이벤트 연결, 테마 적용, 초기 리더보드 렌더링만 담당한다.
if (window.matchMedia?.("(prefers-color-scheme: light)").matches) {
  document.body.classList.add("light");
}

bindEvents();
renderLeaderboard(gameState.leaderboardFilter, gameState.currentPlayer);
