export function formatWon(amount: number): string {
  return `${amount.toLocaleString()}`;
}

const MAN = 10_000;
const EOK = 100_000_000;

function formatCompactUnit(value: number, unit: string): string {
  const rounded = Math.round(value * 10) / 10;
  const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  return `${text}${unit}`;
}

/** 10만원부터 만/억 단위로 축약 표기한다(예: 150000 → "15만", 123450000 → "1.2억"). */
export function formatCompactWon(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs < MAN * 10) {
    return formatWon(amount);
  }
  if (abs < EOK) {
    return `${sign}${formatCompactUnit(abs / MAN, '만')}`;
  }
  return `${sign}${formatCompactUnit(abs / EOK, '억')}`;
}

export function formatExpense(amount: number): string {
  return `${amount > 0 ? '-' : ''}${formatWon(amount)}원`;
}

export function capDigits(
  digitsOnly: string,
  maxDigits: number,
): { value: string; overflow: boolean } {
  if (digitsOnly.length > maxDigits) {
    return { value: digitsOnly.slice(0, maxDigits), overflow: true };
  }
  return { value: digitsOnly, overflow: false };
}

export function truncateDigits(text: string, maxDigits: number): string {
  let digitCount = 0;
  for (let i = 0; i < text.length; i++) {
    if (/\d/.test(text[i])) {
      digitCount++;
      if (digitCount > maxDigits) {
        return text.slice(0, i) + '...';
      }
    }
  }
  return text;
}
