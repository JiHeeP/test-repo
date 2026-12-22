# 수학 오목·풍선

문제를 맞혀야 돌을 놓는 오목·사목과, 답이 적힌 풍선을 터뜨리는 게임. Vite + React.

배포 주소: https://math-omok-balloon.vercel.app/ (분수·소수 곱셈이 없는 이전 버전은 https://math-omok-standalone.vercel.app/ 에 그대로 있음)

두 Vercel 프로젝트 모두 저장소와 연결되어 있지 않아, 머지해도 사이트는 바뀌지 않는다. 배포는 따로 한다.

| 파일 | 하는 일 |
|---|---|
| `src/problems.ts` | 문제 만들기와 채점 (소수의 곱셈 1·2단계, 분수의 곱셈 1~3단계, 곱셈·나눗셈) |
| `src/board.ts` | 판 크기, 승리 판정, 컴퓨터의 수 |
| `src/App.tsx` | 시작 화면(게임·단계·제한 시간 고르기) |
| `src/Omok.tsx`, `src/QuestionModal.tsx` | 오목·사목과 문제 창 |
| `src/Balloon.tsx`, `src/ArcheryRange.tsx` | 풍선 터뜨리기 (소수의 곱셈 1단계). 점수·시간·결과와, 풍선 움직임·화살 |

## 정답 기준

- 분수는 기약분수로 써야 한다. 약분하지 않은 답은 틀린 것으로 치지 않고 다시 쓰게 한다.
- 가분수(7/6)와 대분수(1 1/6)는 둘 다 정답이다. 답이 자연수로 떨어지는 분수 문제는 내지 않는다.
- 소수는 0.10과 0.1을 같은 답으로 본다.

## 실행

```
npm install
npm run dev
npm run build
```
