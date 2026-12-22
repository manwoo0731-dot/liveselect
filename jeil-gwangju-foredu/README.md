# 제일풍경채 광주 포에듀 (A5BL) — 단독 분양 홍보 페이지

리브셀렉트(LIVESELECT) 안에 추가된 **제일풍경채 광주 포에듀** 현장 페이지입니다. 정적 사이트로 GitHub Pages에서
`https://liveselect.co.kr/jeil-gwangju-foredu/` 경로로 서비스됩니다.

- 라이브 URL: https://liveselect.co.kr/jeil-gwangju-foredu/
- 소속 저장소: https://github.com/manwoo0731-dot/liveselect (`repos/liveselect/jeil-gwangju-foredu/`)
- 사이트맵: `repos/liveselect/sitemap.xml` 에 7개 URL 추가 (메인 + 가이드 6)
- 구성: `index.html` · `style.css` · `images/` · `guide/` (질문형 분양 가이드 5편 + 목록) · `favicon.svg` · `llms.txt` · `robots.txt` · `README.md`
- 모든 내부 자산 경로는 상대경로(`./images/...`, `./style.css`, 가이드 페이지는 `../../images/...`)입니다.
- 홈 링크(리브셀렉트): `https://liveselect.co.kr/`

## 분양 가이드 (`/jeil-gwangju-foredu/guide/`)

- 목록: `https://liveselect.co.kr/jeil-gwangju-foredu/guide/` (`guide/index.html`)
- `guide/price/` — 제일풍경채 광주 포에듀 분양가·층별 공급금액·평당가
- `guide/plan/` — 84㎡A vs 84㎡B 평면도 비교 (서비스면적·실사용·전면 폭)
- `guide/payment/` — 1차 계약금 500만 원·중도금 무이자 6회 분납·잔금 35%·6개월 전매
- `guide/benefit/` — 종로엠스쿨·코알라 케어·통근 셔틀버스 2년 무상 특화·다함께돌봄센터
- `guide/location/` — 탄벌지구 개발·학군·수서~광주선·이배재로·입주 예정일(2029.11)
- 공통: `guide/guide.css`, `guide/guide.js`, 상단 헤더·푸터, 하단 관심고객 상담 폼, `Article` + `FAQPage` + `BreadcrumbList` JSON-LD

## 상담·방문 예약 폼 (리브셀렉트 전용 Google Apps Script)

- 엔드포인트: `https://script.google.com/macros/s/AKfycbyOmIQpN19mJtMIjHLaMBnqm0XrNfh3IjQ9zM_VWbMSoSoQpUgeCfOLRFGa0KutkOGqRQ/exec`
- 전송 필드(`URLSearchParams`, `POST`, `mode: 'no-cors'`): `name`, `phone`, `projects`=`제일풍경채 광주 포에듀`, `page`=`jeil-gwangju-foredu`, `referrer`, `pageUrl`, `userAgent`
- 리브셀렉트 메인(`assets/sites.js`)과 같은 웹앱으로 접수되어 `리브셀렉트_상담접수_DB` 시트에 기록되고 `manwoo05@naver.com`으로 알림 메일이 발송됩니다.
- 실제 POST 전송 테스트는 알림 메일 중복을 막기 위해 생략했습니다(코드 검증만).

## 이미지

`images/SOURCES.md` 참고 — 첨부 PDF(`광주_제일풍경채교육자료`)를 3배 해상도로 렌더링해 상단 헤더바·하단 안내 바를 잘라내고 저장했습니다.

## 폰트

- KoPubWorld Dotum (display): `https://cdn.jsdelivr.net/npm/font-kopubworld@1.0.3/css/dotum.min.css`
- Pretendard Variable (body): `https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css`

## 공개 팩트 기준 (요약)

- 현장명: 제일풍경채 광주 포에듀 (A5BL) / 사업명: 광주 탄벌A지구 주택A5공동주택
- 위치: 경기도 광주시 탄벌A지구 주택A5 (탄벌동 203-4 외 57필지)
- 시공: 제일건설㈜ (SINCE 1978, HUG 2020~2025년 6년 연속 최고신용등급 AAA, 국토교통부 시공능력평가 조경부문 2017·2023·2025년 1위)
- 규모: 지하 2층~지상 최고 29층, 6개동, 총 572세대 (전 세대 전용 84㎡ 단일 타입)
- 대지면적 26,057㎡ / 연면적 99,991.8308㎡ / 건폐율 17.63% / 용적률 249.30% / 주차 862대(세대당 1.5대)
- 입주 예정: 2029년 11월 예정
- 84㎡A 419세대 · 84㎡B 153세대, 공급금액 1층 6억 300만 원 ~ 20층 이상 6억 9,100만 원 (타입 동일)
- 계약금 5%(1차 500만 원 정액) · 중도금 60% 전액 무이자(6회 분납) · 잔금 35% · 당첨자 발표일부터 6개월 후 전매 가능
- 대표 상담전화: 1800-1887

## 포함하지 않은 내용

- 공식 홈페이지 대표번호 `1533-7767`, 타 대행사·타사 정보, 타 단지 비교·저격 자료(p.6·7·10·20), 내부 직원교육 문구 및 영업직원 유의사항(p.31)은 사용하지 않았습니다.
