const UNITS = ['KB', 'MB', 'GB'];

function roundToTenth(value: number): number {
  return Math.round(value * 10) / 10;
}

/** 바이트를 1024 기준 KB·MB·GB 로 바꾼다. 0 보다 크면 최소 1KB. */
export function formatFileSize(bytes: number): string {
  if (bytes <= 0) {
    return '0KB';
  }
  let value = Math.max(bytes / 1024, 1);
  let unitIndex = 0;
  // 반올림해서 1024 가 되면 다음 단위로 넘긴다("1024KB" 대신 "1MB").
  while (roundToTenth(value) >= 1024 && unitIndex < UNITS.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${roundToTenth(value)}${UNITS[unitIndex]}`;
}
