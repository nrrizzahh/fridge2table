# fridge2table

냉장고 재료 관리, 월 식비 예산 관리, AI 레시피 추천을 한 화면에서 사용할 수 있는 웹 대시보드입니다.
링크: 
https://nrrizzahh.github.io/fridge2table/
https://fridge2table-1.onrender.com/

# 주요 기능 

내 냉장고 재료 (Fridge Inventory)
- 재료와 수량 추가 및 삭제 ('Enter'키 입력 지원)
- `localStorage`를 사용해 새로고침 후에도 재료목록 유지

식비 예산 관리 (Monthly Budget Tracker)
- 월 예산 설정 및 지출 내역 추가/삭제
- 남은 예산 계산 (초과 시 빨간색 표시), 도넛 차트 및 추이 그래프 실시간 반영
- 예산과 지출 내역 `localStorage` 자동 저장
 
AI 레시피 추천 (AI Chef Recipe Generator)
- 현재 냉장고 재료와 선택 요청사항을 바탕으로 Google Gemini API(`gemini-3.8-flash`)로 레시피 추천
- 보안 처리: API 키를 코드에 직접 넣지 않고 처음 실행 시 입력한 키를 브라우저  `localStorage`에만 저장

# 사용 기술

- Frontend: HTML, CSS, JavaScript
- Storage: 브라우저 `localStorage`
- AI: Google Gemini API (현재: `gemini-3.8-flash`)
- Hosting: GitHub Pages
