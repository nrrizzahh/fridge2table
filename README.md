# 🧊 Fridge2Table

냉장고 재료 관리, 월 식비 예산 관리, AI 레시피 추천을 한 화면에서 사용할 수 있는 웹 대시보드입니다. (컴퓨터공학 웹 프로그래밍 프로젝트)

🔗 배포 링크: https://fridge2table-1.onrender.com/  
*(GitHub Pages: https://nrrizzahh.github.io/fridge2table/ 접속 시 자동 이동)*

---

## ✨ 주요 기능

### 로그인 및 회원가입 (Login / Sign Up)
- 서버 시작 시 기본 계정(`test / 1234`, `admin / 1234`)과 초기 샘플 데이터가 미리 로드됩니다.
- 회원가입 버튼으로 새로운 빈 계정도 바로 만들 수 있습니다.
- `sessionStorage`를 사용해 새로고침 후에도 로그인 상태가 유지됩니다.

### 내 냉장고 재료 (Fridge Inventory)
- 재료와 수량 추가 및 삭제 (`Enter` 키 입력 지원)
- Express 서버 메모리에 계정별로 재료 목록 저장

### 식비 예산 관리 (Monthly Budget Tracker)
- 월 예산 설정 및 지출 내역 추가/삭제
- 남은 예산 계산(예산 초과 시 빨간색 표시), 도넛 차트 및 지출 추이 그래프(SVG) 실시간 반영

### AI 레시피 추천 (AI Chef Recipe Generator)
- 현재 냉장고 재료와 선택 요청사항을 바탕으로 Google Gemini API(`gemini-3.8-flash`)로 간단한 요리 레시피 추천
- API 호출 제한이나 오류 발생 시 백업 모델(`gemini-3.5-flash-lite`) 및 기본 레시피로 안전하게 응답
- 보안 처리: API 키를 코드에 직접 넣지 않고 Render 서버 환경 변수(`GEMINI_API_KEY`)에 안전하게 저장

---

## 🛠️ 사용 기술

- Frontend: HTML, CSS, JavaScript
- Backend: Node.js, Express (`server.js`)
- Storage: 서버 메모리 저장 + sessionStorage (로그인 유지)
- AI: Google Gemini API (`gemini-3.8-flash`, `gemini-3.5-flash-lite`)
- Hosting: Render (클라우드 서버 배포)

---

## 🚀 테스트 방법

1. [https://fridge2table-1.onrender.com/](https://fridge2table-1.onrender.com/) 에 접속합니다. *(무료 서버 특성상 처음 접속 시 깨어나는 데 약 30초 정도 걸릴 수 있습니다.)*
2. 기본 계정 `test / 1234` 또는 `admin / 1234` 로 로그인하거나, **회원가입**으로 새 계정을 만듭니다.
3. 재료를 추가하고 GENERATE RECIPE 버튼을 눌러 AI 레시피를 확인합니다.