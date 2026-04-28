# M.N.G

웹 브라우저에서 실행되는 MediaPipe Hands 기반 손동작 인식 게임입니다. MacBook 내장 카메라로 손 관절 21개 landmark를 추적하고, 손동작을 일정 시간 유지하면 자동 판정합니다.

## 파일 구조

```text
index.html
style.css
app.js
camera.js
gesture.js
game.js
ui.js
leaderboard.js
README.md
```

## 실행 방법

브라우저에서 직접 `index.html`을 열 수 있지만, 카메라 권한 정책 때문에 로컬 서버 실행을 권장합니다.

```bash
python3 -m http.server 8000
```

그 다음 브라우저에서 엽니다.

```text
http://localhost:8000
```

VS Code를 사용한다면 Live Server 확장으로 실행해도 됩니다.

## 게임 구성

- Start Screen: 닉네임 입력, 일반/도전/집중력 훈련 모드 선택, How to play 오버레이
- Game Preview: 선택한 모드의 HUD로 먼저 이동하고, `Game Start`를 누르면 3초 뒤 실제 진행 시작
- 일반 모드 / Standard: 기존 Easy 로직 재사용, 5글자 시퀀스, holdTime 1.0초
- 일반 모드 / Practice: 기존 Practice 로직 재사용, Rock / Paper / Scissors 연습
- 도전 모드 / Time Attack: 기존 Hard 로직 재사용, 8글자 시퀀스, holdTime 0.6초
- 도전 모드 / Speed Combo: 구조만 분리되어 있으며 현재는 Hard 로직 재사용
- 집중력 훈련 모드: 단일 목표 반복, 오답/시간 초과 즉시 종료, 콤보에 따라 제한 시간 감소
- Result Screen: 점수, 정확도, 최고 콤보, localStorage 리더보드
- Start Delay: 게임 화면의 `Game Start` 이후 3초 카운트다운 뒤 목표 표시
- Keyboard: `G H I C M N`, Practice용 `R P S` 지원
- Sound: Web Audio API 비프음, 전역 음소거 버튼

## 집중력 훈련 모드 결과

- Survival Time: 생존 시간
- Max Combo: 최대 연속 정답 수
- Accuracy: 성공률
- Average Reaction Time: 평균 반응 시간

## 손동작 규칙

- `G`: 검지만 펴기
- `H`: 검지 + 중지 펴기
- `I`: 새끼만 펴기
- `C`: 모든 손가락 펴기, Practice Paper와 동일
- `M`: 모든 손가락 접기, Practice Rock과 동일
- `N`: 엄지만 펴기
- Practice Scissors: `H`와 동일

## 리더보드

localStorage key는 `mng_leaderboard`입니다.

```js
[{ name, score, mode, accuracy, date }]
```

최대 50개를 저장하고, 화면에는 전체/Easy/Hard 필터별 상위 10개를 표시합니다.

## 코드 구조

- `camera.js`: MediaPipe Hands, 카메라, landmark 캔버스 렌더링
- `gesture.js`: 손가락 판정, gesture 분류, 최근 5프레임 smoothing
- `game.js`: gameState, 라운드 진행, 점수, 타이밍 판정
- `ui.js`: 화면 전환, HUD, 리더보드 렌더링, 애니메이션 트리거
- `leaderboard.js`: localStorage 기반 점수 저장/조회
