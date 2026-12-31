import { formatFileSize } from '../src/utils/fileSize';

const KB = 1024;
const MB = 1024 * KB;
const GB = 1024 * MB;

describe('formatFileSize', () => {
  it('0이면 0KB', () => {
    expect(formatFileSize(0)).toBe('0KB');
  });

  it('1KB 미만은 1KB', () => {
    expect(formatFileSize(1)).toBe('1KB');
    expect(formatFileSize(KB - 1)).toBe('1KB');
  });

  it('소수는 한 자리까지, .0은 버림', () => {
    expect(formatFileSize(1.5 * KB)).toBe('1.5KB');
    expect(formatFileSize(500 * MB)).toBe('500MB');
    expect(formatFileSize(GB)).toBe('1GB');
    expect(formatFileSize(1.25 * GB)).toBe('1.3GB');
  });

  it('반올림해서 1024가 되면 다음 단위로 넘김', () => {
    expect(formatFileSize(MB - 1)).toBe('1MB');
    expect(formatFileSize(GB - 1)).toBe('1GB');
  });
});
