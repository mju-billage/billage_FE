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
- 재현되면 이 항목에 다시 적고, 안 되면 지운다.

---

## 2. 모임원 납부 내역 조회 API — 장부/정렬 쿼리 파라미터 없음

**현상/생긴 경위**

`GET /api/v1/groups/{groupId}/members/{memberId}/payments` (`memberService.getMemberPayments`)
가 지금 `from`/`to`(기간)만 받는다. 디자인 QA 실측(더보기#200)으로
`MemberPaymentHistoryScreen`에 필터바를 추가하면서 장부 선택 + 정렬순서(최신/과거)
필터도 같이 넣었는데, 서버 파라미터가 없어서 **기간만 서버로 넘기고 장부
필터링·정렬은 클라이언트(`MemberPaymentHistoryScreen.tsx`)에서 임시로 처리**했다.
지금은 이 엔드포인트가 페이지네이션 없이 전체 목록을 한 번에 주기 때문에 클라이언트
처리가 당장 깨지진 않지만, 모임원 1명의 납부 건수가 많아지면(장기 운영) 매번 전체
목록을 받아 클라이언트에서 거르는 구조라 비효율적이고, 서버가 나중에 페이지네이션을
넣으면 클라이언트 필터링 자체가 깨진다.

**물어볼 것**

이 엔드포인트에 `ledgerId`(단일 장부 필터), `sort`(예: `paidAt,desc` /
`paidAt,asc`) 쿼리 파라미터를 추가해줄 수 있는지.

**답이 오면 할 일**

파라미터 추가되면 `memberService.ts`의 `MemberPaymentParams`에 `ledgerId`/`sort`
추가하고, `MemberPaymentHistoryScreen.tsx`의 클라이언트 측 필터링·정렬 로직을
제거하고 서버 호출로 옮긴다.

---

## 3. 보관함 — 용량(byte) 필드 없음

**현상/생긴 경위**

디자인 QA 기대값: 보관함(`ArchiveListScreen`/`ArchiveDetailScreen`)에 각 보관 기록의
데이터 용량을 표기해야 한다. 근데 `GET /api/v1/groups/{groupId}/archives`,
`GET /api/v1/archives/{archiveId}` 응답(`ArchiveSummary`/`ArchiveDetail`,
`src/types/archive.ts`, `src/services/archiveService.ts`)엔 `ledgerCount`/
`entryCount`(개수)만 있고 용량 필드 자체가 없다. 참고로 현재 두 화면 다 이 개수
필드를 실제로 화면에 렌더링하지도 않는 상태(죽은 데이터) — 용량 필드가 추가되면
그 자리에 새로 표기하면 된다.

**물어볼 것**

`ArchiveSummary`/`ArchiveDetail` 응답에 보관 기록의 데이터 용량(byte 등 단위)
필드를 추가해줄 수 있는지.

**답이 오면 할 일**

필드 추가되면 `types/archive.ts`에 용량 필드 추가하고, `ArchiveListScreen.tsx`
카드와 `ArchiveDetailScreen.tsx`에 용량 표기(적절한 단위로 포맷, 예: KB/MB)
추가한다.

---

## 4. 로그인 실패 — 코드 미분기 + 영문 메시지 추정

**현상/생긴 경위**

디자인 QA(2026-11-14): 로그인 화면에서 아이디(이메일) 틀림/비밀번호 틀림
구분 없이 같은 실패 메시지가 뜨고, 그 메시지가 영어로 보인다는 제보.

`POST /api/v1/auth/login` 실패 시 프론트(`LoginScreen.tsx` performLogin)는
이미 `USER_NOT_FOUND`/`INVALID_PASSWORD`/`INVALID_CREDENTIALS` 세 코드를
각각 다른 한국어 메시지로 분기하도록 구현돼 있다(`loginScreenText.ts`,
`apiErrorMessages.ts`). 세 코드 매칭 시엔 백엔드 `message` 값을 쓰지 않고
프론트 상수를 쓰므로, 매칭되면 영어가 나올 수 없다.

같은 메시지만 뜬다 → 백엔드가 이메일 미가입/비밀번호 불일치를 구분하지 않고
같은 코드(아마 `INVALID_CREDENTIALS`) 하나만 내려주는 것으로 보인다.
영어가 보인다 → 유일하게 백엔드 원문을 그대로 노출하는 경로는
`toUserErrorMessage`의 `fieldErrors[0].reason`(`apiErrorMessages.ts`)이다.
백엔드가 이 필드에 영문 텍스트를 채워 보내고 있을 가능성이 있다.

**물어볼 것**

- 로그인 실패 시 이메일 미가입(`USER_NOT_FOUND`)과 비밀번호 불일치
  (`INVALID_PASSWORD`)를 구분해서 코드를 내려줄 수 있는지.
- `fieldErrors[].reason`(또는 `message`)에 영문 텍스트가 들어가는 케이스가
  있는지, 있다면 한국어로 고쳐줄 수 있는지.

**답이 오면 할 일**

코드가 분기되면 프론트는 추가 수정 없이 바로 기대 메시지가 뜬다(이미 분기
구현돼 있음). 영어 원문이 더 나오면 `toUserErrorMessage`의 fieldErrors
우선순위를 재검토한다.

---

## 5. 폴더 목록 — 장부 수정일(updatedAt) 필드 없음

**현상/생긴 경위**

디자인 QA 4차 기대값: 폴더 화면 장부 캡션에 처음엔 생성 날짜, 이후엔 최근 수정
날짜를 보여준다. `GET /api/v1/groups/{groupId}/folder-items` 응답에는 `createdAt`
만 있고 `updatedAt` 이 없어서(`src/services/folderService.ts`) 지금은 생성 날짜만
표시한다.

**물어볼 것**

folder-items 의 장부 항목에 `updatedAt`(내역 추가·수정도 반영되는 값)을 내려줄 수
있는지.

**답이 오면 할 일**

`FolderItemEntry` 에 `updatedAt` 을 추가하고 `FolderScreen.tsx`·
`FolderSelectMoveScreen.tsx` 의 장부 캡션을 수정일 우선으로 바꾼다.

---

## 6. 내역 상세 — 저장된 영수증의 합계(totalAmount) 없음

**현상/생긴 경위**

스캔 직후에는 OCR 응답의 `totalAmount` 를 영수증 합계로 보여준다. 저장한 뒤
`GET /api/v1/entries/{entryId}` 의 `ocr` 에는 `items` 만 있어서 상세 화면은 내역
금액을 합계로 쓴다. 사용자가 "스캔된 내용으로 반영할까요?"에서 "아니요"를 누르고
저장하면 품목과 합계가 안 맞는다.

**물어볼 것**

내역 상세의 `ocr` 에 영수증 `totalAmount` 를 함께 내려줄 수 있는지.

**답이 오면 할 일**

`EntryOcr` 에 합계를 추가하고 `TransactionDetailScreen.tsx` 의 `Receipt` 합계를 그
값으로 바꾼다.
