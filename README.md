# NUHAV BALLET Website

현재 버전은 NUHAV BALLET 홈페이지의 실제 정적 웹사이트 초안입니다.

## 구성
- index.html
- styles.css
- script.js

## 현재 반영된 내용
- NUHAV BALLET 브랜드형 홈페이지
- PHILOSOPHY / PROGRAM / DIRECTOR / ADMISSION / SCHEDULE / SPACE / VISIT / CONTACT
- Director: LIM DOH HEE
- Adult BASIC 1H
- DEVELOP 1H 20MIN / 현재 미개설
- Kinder / Junior / 초등 중급
- 입시·전공 과정: 바로 등록 불가, 사전 상담 + 레벨테스트 필수
- 주소: 경기도 부천시 원미구 소향로 51 메디위즈 202호
- 전화: 010-8383-5646
- 수강료: 카카오톡 문의
- 모바일 반응형
- 스크롤 reveal / slow zoom / moving typography 등 절제된 모션

## 다음 수정할 것
1. 실제 원장 프로필 사진으로 DIRECTOR PORTRAIT 교체
2. 실제 학원 사진 4~8장으로 SPACE 영역 교체
3. 카카오톡 채널 URL
4. 네이버 플레이스 / 지도 URL
5. 인스타그램 URL
6. 원장 경력 상세 accordion 추가 여부
7. 도메인 연결

## 로컬에서 보기
index.html을 브라우저에서 열면 됩니다.

외부 폰트는 Google Fonts를 사용하기 때문에 인터넷 연결이 있어야 폰트가 동일하게 보입니다.


## V2
- 실제 학원 사진 반영
- Director 프로필 사진 반영
- 학력 표기
- Somatic Approach 섹션 추가
- 허위 수상 경력은 포함하지 않음

## 수업 시간표 (2027년 2월 1일 적용)
- 원본은 `data/schedule.json` 한 곳입니다. 요일·시작 시각·과정만 담고, 종료 시각·소요 시간·강사·정원·가격은 넣지 않습니다.
- 원본을 고친 뒤 `node tools/build-schedule.mjs`를 실행하면 `index.html`의 시간표(PC·모바일 공통 주간 표·과정 안내)와 구조화 데이터(JSON-LD)가 함께 다시 만들어집니다. 생성된 `index.html`까지 커밋하세요.
- `node tools/build-schedule.mjs --check`로 원본 형식과 `index.html` 일치 여부를 확인할 수 있습니다.
- Cloudflare Pages에는 빌드 명령이 없으므로 저장소의 파일이 그대로 배포됩니다(`main` 반영 시 자동 배포).
- 적용일 전에는 새 시간표에 '예정' 표시를 하고, 현재 시간표 이미지(`schedule_adult.png` 등)를 접어서 함께 보여줍니다. 적용일(한국 시간)부터는 현재 시간표 영역이 자동으로 숨겨집니다.
- 날짜별 화면 확인: 주소 뒤에 `?schedule_date=2027-02-01`처럼 붙이면 그 날짜 기준으로 보입니다.
- 시간표 안내 이미지: `schedule_2027-02.webp`
- `style.css`·`script.js`·`schedule.js`를 고치면 `index.html`의 `?v=` 값을 새 날짜로 바꿔 주세요. 브라우저가 예전 파일을 최대 4시간 저장해 두기 때문에, 바꾸지 않으면 일부 방문자에게 화면이 깨져 보일 수 있습니다.
