# 리브셀렉트 LIVESELECT

> 집은 Buy(사는 것)가 아니라 Live(사는 것)입니다.
> 실거주·선착순 분양 조건·세금·수수료까지 한눈에 비교하는 아파트 큐레이션 포털.

- 라이브: https://liveselect.co.kr/
- 계산기: https://liveselect.co.kr/calculators.html

## 구성

```
index.html              메인 v2 — 현장 고르기 중심 (히어로 · 현장 목록 · 보조 도구 3열 띠 · 1:1 주거·청약·대출 상담 창구 · FAQ)
calculators.html        세금·수수료 계산기 4종 (탭 UI, #acq / #transfer / #broker / #resale · 안내 박스는 details 접힘 · 분양권 전매 절차 가이드)
movein.html             입주 10단계 체크리스트 (준비 순서 가이드 · localStorage 저장)
insights/index.html     뉴스 스크랩·칼럼 목록 (카테고리 필터: 전체 · 시장·규제 스크랩 · 청약·대출 가이드 · 실무 칼럼)
insights/presale-house-count.html  실무 칼럼 1편 — 「분양권·미분양, 언제 주택수에 들어가고 언제 무주택일까? (청약·취득세·양도세 3단 정리)」
assets/styles.css       공통 스타일 (네이비 #162642 · 화이트 · 스카이블루 / Pretendard · Noto Sans KR)
assets/sites.json       현장 목록 데이터 (카드 · 권역 필터 · 상세 모달 · 상담 폼 칩의 단일 소스)
assets/sites.js         sites.json 렌더링 · 필터 · 모달 · 상담 폼 검증
assets/calc.js          계산기 4종 로직 (클라이언트 전용, 입력값 전송 없음)
assets/movein.js        입주 10단계 체크리스트 (localStorage 저장) · 헤더 메뉴
assets/insights.js      뉴스·칼럼 카테고리 필터 · 헤더 메뉴
images/                 현장 이미지 · OG 이미지
robots.txt / sitemap.xml / llms.txt
```

## 새 현장 추가하기

`assets/sites.json`의 `categories`와 `sites`에 항목을 추가하면 메인 카드·권역/유형 필터·상세 모달·상담 폼 칩이 자동으로 늘어납니다.

```json
{
  "id": "site-id",
  "name": "현장명",
  "en": "ENGLISH NAME",
  "region": "metro",
  "regionLabel": "수도권",
  "type": "apartment",
  "typeLabel": "아파트",
  "status": "분양 중",
  "badge": "신규 등록",
  "summary": "카드 요약 문구",
  "description": "모달 상세 소개",
  "price": "공급금액 범위",
  "priceNote": "기준 메모",
  "cardSpecs": [["규모", "…"], ["입주 예정", "…"]],
  "tags": ["태그1", "태그2"],
  "image": "images/site-id.jpg",
  "imageAlt": "이미지 대체 텍스트",
  "site": "https://official-site.example/",
  "specs": [["위치", "…"]],
  "points": ["체크포인트 1", "체크포인트 2"],
  "note": "자료 기준일·출처 안내"
}
```

- `type`은 `apartment`(아파트) / `officetel`(오피스텔) / `mixed`(주상복합) 등을 사용할 수 있고, 유형 필터 옵션은 `sites.json`에서 자동 생성됩니다.
- `categories`의 각 항목은 `{ "key": "...", "label": "..." }` 형식이며, 등록 현장이 1곳 이상인 권역만 필터에 노출됩니다.
- 문구 작성 시 금융·납부 유예 관련 표현, 개인 1인칭 경력, 타사 홍보 링크는 넣지 않습니다.

## 뉴스 스크랩·칼럼(`insights/`) 추가하기

- **기사 스크랩·새 칼럼 1편 추가** — `insights/index.html`의 `#insightCards` 안에 `.insight-card` 한 장을 복사해 추가합니다. `data-category`에는 `market`(시장·규제 스크랩) / `guide`(청약·대출 가이드) / `column`(실무 칼럼) 중 하나를 지정하고, 카테고리 칩의 숫자(`<span>`)와 첫 배너의 링크를 함께 갱신합니다.
- **칼럼 본문** — `insights/presale-house-count.html`을 템플릿으로 복사해 파일명을 바꾸고, 헤더·푸터의 상대 경로(`../index.html`, `../assets/styles.css?v=7`, `../assets/insights.js?v=7`)와 canonical·og:url을 새 주소로 맞춥니다.
- 목록 페이지는 `.insight-card`의 `data-category`를 읽어 필터링하므로(`assets/insights.js`), 카드를 추가하기만 하면 필터 칩에 자동 반영됩니다.
- 각 글은 발행일·기준일과 근거 법령(조문·시행일)을 본문 하단에 명시하고, 마지막 `#apply`(메인 1:1 상담 창구) 링크를 연결합니다.

## 세금·수수료 계산기 기준 (2026-12-21)

- **취득세** — 지방세법 제11조·제13조의2·제151조, 농어촌특별세법. 1주택 6억 이하 1% / 6~9억 누진 ((가액×2÷3억−3)%, 소수점 넷째 자리 반올림) / 9억 초과 3%, 조정 2주택·비조정 3주택 8%, 조정 3주택 이상·비조정 4주택 이상·법인 12%, 지방교육세·농특세(전용 85㎡ 초과) 반영. 생애최초 감면 등은 미반영.
- **양도소득세** — 소득세법 제55조·제104조. 기본세율 6~45% 8단계 누진 + 지방소득세 10%, 주택 1년 미만 70%·2년 미만 60%, 분양권 1년 미만 70%·1년 이상 60%, 일반 아파트 3년 이상 보유 시 장기보유특별공제 표1 반영, 양도소득 기본공제 250만 원(선택). 1세대 1주택 비과세·고가주택·다주택 중과는 참고 안내(자동 판정 미반영).
- **중개수수료** — 공인중개사법 시행규칙 별표1 (2021.10.19 시행). 5천만 미만 0.6%(한도 25만), 5천만~2억 0.5%(한도 80만), 2~9억 0.4%, 9~12억 0.5%, 12~15억 0.6%, 15억 이상 0.7%. 분양권 거래금액 = 기납입금(융자 포함) + 프리미엄. 부가세 10% 별도.
- **분양권 전매 실수령액** — 프리미엄 − 예상 양도세(국세 + 지방세) − 예상 중개수수료(부가세 포함) = 최종 실수령액. 예상 중개수수료는 자동으로 필요경비에 포함.

> 모든 계산은 참고용 모의 계산이며, 실제 금액은 위택스·홈택스·세무사·공인중개사 확인이 필요합니다.

## 분양권 전매 절차 가이드 (`calculators.html#resale`)

- **일반 매매** — 매매계약 체결 → 부동산 거래(실거래가) 신고(30일 이내) → 중도금 대출 은행 승계 심사 → 시행사·신탁사 명의변경(권리의무승계) → 양도소득세 예정신고(양도일이 속한 달 말일부터 2개월 이내)
- **가족·부부 증여** — 증여계약서 작성 → 시·군·구청 검인 → 중도금 대출 채무승계(부담부증여 여부 확인) → 시행사·신탁사 명의변경 → 증여세 신고(3개월 이내, 부담부증여 시 양도세 2개월 이내 별도 신고)
- 현장·시행사·은행별로 필요 서류(인감증명서, 신분증 등) 및 일정이 다를 수 있어 사전 확인 안내를 함께 표시합니다.

## 상담 폼 연결 (추후)

`assets/sites.js` 상단의 `FORM_ENDPOINT`에 Google Apps Script 웹앱 URL 등을 넣으면 상담 신청 폼이 실제 접수됩니다. 비어 있으면 제출 시 “입력 내용이 전송·저장되지 않았습니다” 안내만 표시됩니다. 상담 폼 칩은 상담 항목(현장·미분양 추천, 주담대·대출 규제 상담, 청약 자격·일정 상담)과 등록 현장으로 구성됩니다. `index.html?interest=loan#apply`처럼 이동하면 해당 `#chip-{id}` 칩이 자동 선택됩니다.

## 커스텀 도메인 연결 (`liveselect.co.kr`)

1. 루트 `CNAME` 파일에 `liveselect.co.kr` 입력 완료.
2. DNS A 레코드 4개(`185.199.108.153`·`185.199.109.153`·`185.199.110.153`·`185.199.111.153`) 연결 완료.
3. GitHub 저장소 Settings → Pages → Custom domain에 `liveselect.co.kr` 입력 후 HTTPS 강제 (저장소 관리자만 가능).
4. `index.html`·`calculators.html`·`movein.html`·`insights/`의 canonical/og:url·JSON-LD, `sitemap.xml`, `robots.txt`, `llms.txt` URL을 새 도메인으로 치환 완료.

## 배포

GitHub Pages (branch `main` / root). 저장소: https://github.com/manwoo0731-dot/liveselect
