import { toUserErrorMessage } from '../src/constants/apiErrorMessages';

const invalidRequest = (...reasons: string[]) => ({
  code: 'INVALID_REQUEST',
  message: '요청 값이 올바르지 않습니다.',
  fieldErrors: reasons.map(reason => ({ field: 'email', reason })),
});

describe('toUserErrorMessage', () => {
  it('영어 사유는 버리고 코드 문구를 보여줌', () => {
    expect(
      toUserErrorMessage(invalidRequest('must be a well-formed email address')),
    ).toBe('입력값을 다시 확인해주세요.');
  });

  it('한글이 있는 첫 사유를 보여줌', () => {
    expect(
      toUserErrorMessage(
        invalidRequest('must not be blank', '메모는 30자 이하여야 합니다.'),
      ),
    ).toBe('메모는 30자 이하여야 합니다.');
  });
});
