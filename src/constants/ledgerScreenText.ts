export const LEDGER_CREATE_TITLE = '장부 생성하기';
export const LEDGER_CREATE_SUBTITLE = '새 장부로 내역 관리를 시작해보세요.';
export const LEDGER_NAME_LABEL = '장부 이름';
export const LEDGER_NAME_PLACEHOLDER = '장부 이름을 입력해주세요.';
export const LEDGER_NAME_HELPER = '* 최대 20자 이내로 입력할 수 있어요.';
export const LEDGER_NAME_MAX_LENGTH = 20;
export const LEDGER_BUDGET_LABEL = '예산 설정';
export const LEDGER_BUDGET_PLACEHOLDER = '예산 금액을 입력해주세요.';
export const LEDGER_BUDGET_MAX = 999_999_999;
export const LEDGER_CREATE_SUBMIT_LABEL = '생성하기';

export const LEDGER_LEAVE_CONFIRM_TITLE = '장부 생성을 그만둘까요?';
export const LEDGER_LEAVE_CONFIRM_DESCRIPTION =
  '작성 중인 내용은 저장되지 않아요.';
export const LEDGER_LEAVE_CONFIRM_LABEL = '그만두기';
export const LEDGER_LEAVE_CANCEL_LABEL = '취소';

export const LEDGER_MENU_BUDGET = '예산 설정';
export const LEDGER_MENU_RENAME = '장부 이름 변경';
export const LEDGER_MENU_DELETE = '장부 삭제';

export const LEDGER_RENAME_DIALOG_TITLE = '장부 이름 변경하기';
export const LEDGER_RENAME_PLACEHOLDER = '변경할 이름을 입력해주세요.';
export const LEDGER_RENAME_CONFIRM_LABEL = '변경';

export const LEDGER_BUDGET_DIALOG_TITLE = '예산 설정하기';
export const LEDGER_BUDGET_SAVE_LABEL = '저장';

export const LEDGER_DELETE_DIALOG_TITLE = (name: string) => `'${name}' 장부를 삭제할까요?`;
export const LEDGER_DELETE_DIALOG_DESCRIPTION =
  '삭제한 장부는 다시 복구할 수 없어요.';
export const LEDGER_DELETE_CONFIRM_LABEL = '삭제';

export const SNACKBAR_LEDGER_RENAMED = '변경 사항이 저장되었어요.';
export const SNACKBAR_LEDGER_DELETED_SUFFIX = ' 장부가 삭제되었어요.';

export const LEDGER_COUNT_SUFFIX = ' 건';
export const LEDGER_LIST_EMPTY_TITLE = '아직 내역이 존재하지 않아요.';
export const LEDGER_LIST_EMPTY_SUBTITLE =
  '내역을 추가하여 모임 장부를 정리해보세요.';
export const LEDGER_DETAIL_LOADING = '장부 정보를 불러오는 중이에요.';
export const LEDGER_DETAIL_RETRY_LABEL = '다시 시도';
export const LEDGER_ENTRIES_LOADING_MORE = '불러오는 중...';

export const LEDGER_SEARCH_PLACEHOLDER = '내역명, 장부명을 입력해주세요.';
export const LEDGER_SEARCH_EMPTY = '해당되는 내역이 없어요';
export const LEDGER_ENTRY_SEARCH_EMPTY = '해당되는 내역이 없어요';

export const FILTER_SHEET_TITLE = '필터 선택';
export const FILTER_PERIOD_LABEL = '기간';
export const FILTER_PERIOD_ALL = '전체';
export const FILTER_PERIOD_1MONTH = '1개월';
export const FILTER_PERIOD_3MONTH = '3개월';
export const FILTER_PERIOD_6MONTH = '6개월';
export const FILTER_PERIOD_CUSTOM = '직접입력';
export const FILTER_TYPE_LABEL = '구분';
export const FILTER_TYPE_ALL = '전체';
export const FILTER_STATUS_LABEL = '승인 상태';
export const FILTER_STATUS_ALL = '전체';
export const FILTER_STATUS_PENDING = '승인 대기';
export const FILTER_STATUS_APPROVED = '승인 완료';
export const FILTER_TYPE_INCOME = '수입';
export const FILTER_TYPE_EXPENSE = '지출';
export const FILTER_SORT_LABEL = '정렬 순서';
export const FILTER_SORT_LATEST = '최신순';
export const FILTER_SORT_OLDEST = '과거순';
export const FILTER_RESET_LABEL = '초기화';
export const FILTER_APPLY_LABEL = '적용하기';

export const TRANSACTION_DETAIL_TITLE = '상세 내역';
export const TRANSACTION_DATE_LABEL_INCOME = '수입일';
export const TRANSACTION_DATE_LABEL_EXPENSE = '지출일';
export const TRANSACTION_DATE_LABEL_DUES = '납부 마감일';
export const TRANSACTION_ITEM_NAME_LABEL = '내역명';
export const TRANSACTION_MANAGER_LABEL = '담당자';
export const TRANSACTION_LEDGER_LABEL = '장부';
export const TRANSACTION_MEMO_LABEL = '메모';
export const TRANSACTION_MEMO_PLACEHOLDER = '메모를 남길 수 있어요';
export const TRANSACTION_MEMO_EMPTY_PLACEHOLDER = '-';
export const TRANSACTION_RECEIPT_LABEL = '증빙 자료';
export const TRANSACTION_RECEIPT_DETAIL_LABEL = '증빙 자료 세부 내역';
export const TRANSACTION_RECEIPT_ITEM_NAME_LABEL = '상품명';
export const TRANSACTION_RECEIPT_QUANTITY_LABEL = '수량';
export const TRANSACTION_RECEIPT_UNIT_PRICE_LABEL = '단가';
export const TRANSACTION_RECEIPT_AMOUNT_LABEL = '금액';
export const TRANSACTION_RECEIPT_TOTAL_LABEL = '합계';
export const TRANSACTION_RECEIPT_ITEMS_EMPTY_LABEL = '품목을 읽지 못했어요';
export const TRANSACTION_PAYER_COUNT_SUFFIX = '명';
export const TRANSACTION_DUES_DETAIL_CTA_LABEL = '회비 상세보기';
export const TRANSACTION_DELETE_CONFIRM_TITLE = '내역을 삭제 하시겠습니까?';
export const TRANSACTION_DELETE_CONFIRM_DESCRIPTION =
  '삭제 이후에는 데이터 복구가 어렵습니다.';
export const TRANSACTION_DELETE_CONFIRM_LABEL = '삭제하기';

export const TRANSACTION_DETAIL_LOADING = '내역을 불러오는 중이에요.';
export const TRANSACTION_DETAIL_RETRY_LABEL = '다시 시도';
export const TRANSACTION_APPROVE_LABEL = '승인하기';
export const SNACKBAR_ENTRY_APPROVED = '내역이 승인되었어요.';
