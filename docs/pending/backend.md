# 백엔드 확인 대기

서버 응답이 바뀌거나 백엔드가 답해야 풀리는 것들. 디자인·기능 QA가 한 바퀴 돈 뒤에 모아서 전달하기로 했다. (2026-10-13 결정)

---

## 1. 카카오 소셜 로그인 SOCIAL_TOKEN_INVALID

**현상/생긴 경위**

개발 서버(https://220-66-233-75.nip.io)에서 카카오 소셜 로그인 시
`POST /api/v1/auth/social/login` 요청이 `SOCIAL_TOKEN_INVALID` 로 거절된다.
앱 쪽 카카오 SDK 로그인(키 해시 검증 포함)은 성공한다. 2026-10-16 확인.

앱이 보내는 값: `{ provider: "KAKAO", token: <카카오 SDK access token> }`
Swagger 의 요청 형식과 같다(`src/services/authService.ts` socialLogin).

**답 (백엔드, 2026-11-08/09)**

- 서버는 access token 을 받는 게 맞다(id_token 아님). 지금 보내는 형식이 맞다.
- 11-03 배포로 (1) 토큰이 서버의 카카오 앱에서 발급됐는지 확인하고, (2) 실패
  사유를 서버 로그에 남기도록 고쳤다.
- 배포 뒤로 카카오 로그인 시도 기록이 아예 없다 — 한 번 다시 시도하고 시각을
  알려달라고 했다.

**할 일**

- 실기기에서 카카오 로그인 한 번 더 시도하고 시각을 백엔드에 전달해 로그 확인
  요청한다.
- 같이 확인해 달라고 한 것: (1) 카카오 로그인 동의 항목에서 이메일이 필수인지
  (2) 앱의 네이티브 앱 키와 서버에 등록된 카카오 앱이 같은지 — 카카오
  디벨로퍼스 콘솔에서 확인.
- v18부터 앱 ID(`com.kimdullbonglee.billage`)와 서명 키가 바뀌었다. 카카오
  콘솔에 새 패키지명과 키 해시가 등록돼 있는지도 함께 확인한다.
- 재현되면 이 항목에 다시 적고, 안 되면 지운다.

---

## 2. 모임원 납부 내역 조회 API — 장부 필터(ledgerId) 없음

**현상/생긴 경위**

`GET /api/v1/groups/{groupId}/members/{memberId}/payments` 에 `keyword`, `sort`,
`page`, `size` 는 추가됐고 `ledgerId` 만 없다(2026-12-31 운영 API 문서 확인).
`page`·`size` 를 보내지 않으면 서버가 전체를 내려주므로, 장부 필터와 정렬을
앱에서 처리하는 지금 방식은 문제없이 동작한다. 급하지 않다.

**물어볼 것**

페이지 단위로 받게 될 때를 위해 `ledgerId` 를 추가해줄 수 있는지.

**답이 오면 할 일**

`memberService.ts` 의 `MemberPaymentParams` 에 `ledgerId`/`sort`/`page` 를 추가하고
`MemberPaymentHistoryScreen.tsx` 의 필터링·정렬·합계를 서버 값으로 옮긴다.

---

## 4. 입력값 검증 오류 — 사유 일부가 영어

**현상/생긴 경위**

`INVALID_REQUEST` 응답의 `fieldErrors[].reason` 이 요청 DTO 에 문구를 적지 않은
항목은 영어로 온다. 예: `POST /api/v1/auth/login` 에 잘못된 이메일을 보내면
`must be a well-formed email address`, 빈 비밀번호는 `must not be blank`
(2026-12-31 운영 서버 확인). 앱은 한글이 든 사유만 보여주고, 없으면 "입력값을 다시
확인해주세요."로 바꿔 보여준다.

**물어볼 것**

나머지 검증 항목에도 한국어 문구를 넣어줄 수 있는지.

**답이 오면 할 일**

앱 수정 없이 서버 문구가 그대로 보인다.

---

## 5. 폴더 목록 — 장부 수정일(updatedAt) 필드 없음

**현상/생긴 경위**

디자인 QA 4차 기대값: 폴더 화면 장부 캡션에 처음엔 생성 날짜, 이후엔 최근 수정
날짜를 보여준다. `GET /api/v1/groups/{groupId}/folder-items` 응답에는 `createdAt`
만 있고 `updatedAt` 이 없어서(`src/services/folderService.ts`) 지금은 생성 날짜만
표시한다. (2026-12-31 운영 API 문서에서 아직 없음 확인. 장부 상세 응답에는 있지만
장부 이름·예산·폴더가 바뀔 때만 갱신되고 내역을 추가·수정해도 그대로다.)

**물어볼 것**

folder-items 의 장부 항목에 `updatedAt`(내역 추가·수정도 반영되는 값)을 내려줄 수
있는지.

**답이 오면 할 일**

`FolderItemEntry` 에 `updatedAt` 을 추가하고 `FolderScreen.tsx`·
`FolderSelectMoveScreen.tsx` 의 장부 캡션을 수정일 우선으로 바꾼다.

---

## 7. 내 프로필 — 전화번호 없음

**현상/생긴 경위**

시안 76:21275 의 "로그인 계정" 카드에는 이메일 아래에 전화번호가 있다.
`GET /api/v1/auth/me` 응답에는 전화번호가 없고 가입 때도 받지 않는다(2026-12-31
운영 API 문서 확인).

**물어볼 것**

회원 전화번호를 저장하고 내려줄 계획이 있는지. 없으면 시안에서 빼야 한다.

**답이 오면 할 일**

필드가 생기면 `MyProfileScreen.tsx` 에 전화번호 줄을 추가한다.
