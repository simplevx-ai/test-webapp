# 테스트웹앱 프로그램

연봉 실수령액·퇴직금·실업급여·대출 이자·평수·취득세·디데이·만 나이·글자수 세기·사다리타기 등 생활 도구 30개.

- 주소: https://simplevx-ai.github.io/test-webapp/
- 계산기마다 따로 주소가 있어요 (예: `/test-webapp/severance/`). 블로그 글에서 바로 연결하세요.
- 입력한 값은 기기 밖으로 나가지 않아요.
- 계산 결과는 참고용이에요.

## 고칠 때
- 공통 디자인·도움 코드: `assets/common.css`, `assets/common.js` (30개 목록 `TOOLS`)
- 계산기: `<slug>/index.html`, `<slug>/app.js`
- 시험: `node tools/test-<slug>.cjs`
- 고친 뒤: `index.html` 의 `APP_VERSION` 올리기 → `node tools/build.mjs` (첫 화면 목록·sitemap.xml·sw.js 다시 만듦)
- 세금·보험·최저임금이 들어간 계산기는 해마다 1월에 숫자 확인
