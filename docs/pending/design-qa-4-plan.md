# 디자인 QA 4차 — 남은 확인

2026-12-30, 피그마 `JVNTSDj5B7aERTDO9zvoAV` 기준. 여섯 페이지의 시안 화면을
360×740 에서 글자별 위치·크기·색까지 재서 맞췄다(납부관리·더보기 주석 378개 포함). 남은 것만 적는다.
확인이 끝난 항목은 지운다.

---

## 1. 카드·주석과 시안이 달라 골라서 적용한 것 (디자이너 확인)

- 124:29211 ↔ 496:26699 캘린더 금액 색: 두 카드가 반대. 시안대로 수입 파랑·지출 검정.
- 68:8252 모임원 납부 내역 배경: 주석은 `fill/neutral-normal`(회색), 시안은 흰색. 흰색 적용.
- 76:18700 "권한 설정" 글자: 주석은 H3, 시안은 Subtitle3. Subtitle3 적용.
- 642:44959 폴더 리스트 좌우 여백: 카드는 20, 시안은 24. 20 적용.
- 496:26782 알림 아이콘: 카드는 16, 시안은 21. 16 적용(박스는 32).
- 76:21284 "로그인 계정": 주석은 Overline, 시안은 Caption. Caption 적용.
- 217:53312 내역 추가 라벨: 카드는 Subtitle3, 시안은 Subtitle4. Subtitle4 유지.
- I68:7081 회비 요청 입력칸 테두리: 주석은 `foreground/neutral-subtle`, 시안은 연한 회색. 연한 회색 적용.
- 68:7652 마감된 회비 상세: 시안은 "미납부" 탭이 열려 있고 앱은 "납부 완료"로 연다. 앱 동작 유지.
- 47:5737 가입 정보: 시안은 "비밀번호 확인" 아래에도 비밀번호 규칙을 적었고 앱은 비밀번호 칸에만 있다. 앱 유지.
- 103:11674 알림 본문의 `[이름]`: 시안은 보통 굵기, 앱은 굵게. 앱 유지.
- 76:20409 보관함 상세 요약 카드: 시안에 화살표가 있으나 눌러서 갈 화면이 없어 넣지 않음.

## 2. 시안에 문구가 없는 "~습니다"체 (기획 확인)

`apiErrorMessages.ts` `DUES_DUE_DATE_PAST`, `loginScreenText.ts` 의 `LOGIN_GENERIC_ERROR`·
`LOGIN_SOCIAL_SDK_ERROR`·`LOGIN_SOCIAL_PARSE_ERROR`, `settingsScreenText.ts`
`PASSWORD_CHANGE_FORMAT_ERROR`, `signupInfoText.ts` 의 `SIGNUP_GENERIC_ERROR`·
`SOCIAL_SIGNUP_GENERIC_ERROR`. 나머지 화면은 "~요"체다.

## 3. 앱만으로 못 고치는 것

- 50:8458 로그인 오류를 아이디/비밀번호로 구분 — `backend.md` 4
- 496:26806 알림 문구 — `planning.md` 7
- 642:45025 장부 최근 수정 날짜 — `backend.md` 5
- 76:20793 보관함 용량(GB) — `backend.md` 3
- 저장된 영수증 합계 — `backend.md` 6
- 76:21275 내 프로필 전화번호, 76:18682 다른 관리자 이메일: 서버 응답에 값이 없음
