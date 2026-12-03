/* eslint-disable no-bitwise -- base64/UTF-8 바이트 인코딩은 비트 연산이 본질이다 */
import Share from 'react-native-share';
import type { ReportDetail } from '../types/report';
import { formatExpense, formatWon } from './currency';
import { formatDateDot } from './dueDate';
import {
  REPORT_DETAIL_CREATED_AT_LABEL,
  REPORT_DETAIL_EMPTY,
  REPORT_DETAIL_EXPENSE_LABEL,
  REPORT_DETAIL_INCOME_LABEL,
  REPORT_DETAIL_PERIOD_LABEL,
} from '../constants/reportScreenText';

const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function bytesToBase64(bytes: number[]): string {
  let result = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = bytes[i + 1];
    const b2 = bytes[i + 2];
    result += BASE64_CHARS[b0 >> 2];
    result += BASE64_CHARS[((b0 & 0x03) << 4) | (b1 === undefined ? 0 : b1 >> 4)];
    result +=
      b1 === undefined ? '=' : BASE64_CHARS[((b1 & 0x0f) << 2) | (b2 === undefined ? 0 : b2 >> 6)];
    result += b2 === undefined ? '=' : BASE64_CHARS[b2 & 0x3f];
  }
  return result;
}

/** RN(Hermes) 전역에 `TextEncoder`/`btoa`가 없다 — 문자열을 직접 UTF-8 바이트로 풀어서 인코딩한다. */
function toUtf8Bytes(text: string): number[] {
  const bytes: number[] = [];
  for (let i = 0; i < text.length; i++) {
    let codePoint = text.charCodeAt(i);
    if (codePoint >= 0xd800 && codePoint <= 0xdbff && i + 1 < text.length) {
      const low = text.charCodeAt(i + 1);
      if (low >= 0xdc00 && low <= 0xdfff) {
        codePoint = (codePoint - 0xd800) * 0x400 + (low - 0xdc00) + 0x10000;
        i++;
      }
    }
    if (codePoint < 0x80) {
      bytes.push(codePoint);
    } else if (codePoint < 0x800) {
      bytes.push(0xc0 | (codePoint >> 6), 0x80 | (codePoint & 0x3f));
    } else if (codePoint < 0x10000) {
      bytes.push(
        0xe0 | (codePoint >> 12),
        0x80 | ((codePoint >> 6) & 0x3f),
        0x80 | (codePoint & 0x3f),
      );
    } else {
      bytes.push(
        0xf0 | (codePoint >> 18),
        0x80 | ((codePoint >> 12) & 0x3f),
        0x80 | ((codePoint >> 6) & 0x3f),
        0x80 | (codePoint & 0x3f),
      );
    }
  }
  return bytes;
}

function utf8ToBase64(text: string): string {
  return bytesToBase64(toUtf8Bytes(text));
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * 보고서 상세 화면에 보이는 것만 그대로 재현한다. 리포트 타입마다 화면 구성이 달라서
 * (BY_PERIOD는 상단에 전체 합계 + 장부명만, BY_LEDGER는 장부별 수입/지출 카드) 그 차이도 그대로 따른다.
 */
export function buildReportHtml(report: ReportDetail): string {
  const periodText = `${formatDateDot(report.startDate)} - ${formatDateDot(report.endDate)}`;

  const ledgerSection =
    report.ledgers.length === 0
      ? `<p class="empty">${escapeHtml(REPORT_DETAIL_EMPTY)}</p>`
      : report.reportType === 'BY_PERIOD'
      ? `<ul class="ledger-list">${report.ledgers
          .map(ledger => `<li>${escapeHtml(ledger.ledgerName)}</li>`)
          .join('')}</ul>`
      : `<div class="ledger-cards">${report.ledgers
          .map(
            ledger => `
          <div class="card">
            <div class="card-title">${escapeHtml(ledger.ledgerName)}</div>
            <div class="row">
              <span>${REPORT_DETAIL_INCOME_LABEL}</span>
              <span class="income">${formatWon(ledger.totalIncome)}원</span>
            </div>
            <div class="row">
              <span>${REPORT_DETAIL_EXPENSE_LABEL}</span>
              <span>${formatExpense(ledger.totalExpense)}</span>
            </div>
          </div>`,
          )
          .join('')}</div>`;

  const summarySection =
    report.reportType === 'BY_PERIOD'
      ? `<div class="card">
        <div class="row">
          <span>${REPORT_DETAIL_INCOME_LABEL}</span>
          <span class="income">${formatWon(report.summary.totalIncome)}원</span>
        </div>
        <div class="row">
          <span>${REPORT_DETAIL_EXPENSE_LABEL}</span>
          <span>${formatExpense(report.summary.totalExpense)}</span>
        </div>
      </div>`
      : '';

  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(report.title)}</title>
<style>
  body { font-family: -apple-system, Roboto, sans-serif; background: #f5f6f8; color: #1a1a1a; margin: 0; padding: 24px 16px; }
  h1 { font-size: 20px; margin: 0 0 4px; }
  .meta { color: #8a8f98; font-size: 13px; margin-bottom: 20px; }
  .card { background: #fff; border-radius: 12px; padding: 16px; margin-bottom: 12px; box-shadow: 0 1px 2px rgba(0,0,0,0.06); }
  .card-title { font-weight: 600; margin-bottom: 8px; }
  .row { display: flex; justify-content: space-between; padding: 4px 0; font-size: 14px; }
  .income { color: #2f80ed; }
  .ledger-list { list-style: none; padding: 0; margin: 0; }
  .ledger-list li { background: #fff; border-radius: 12px; padding: 14px 16px; margin-bottom: 8px; font-size: 14px; }
  .empty { color: #8a8f98; text-align: center; padding: 40px 0; }
</style>
</head>
<body>
  <h1>${escapeHtml(report.title)}</h1>
  <div class="meta">
    ${REPORT_DETAIL_CREATED_AT_LABEL} ${formatDateDot(report.createdAt)}<br />
    ${REPORT_DETAIL_PERIOD_LABEL} ${periodText}
  </div>
  ${summarySection}
  ${ledgerSection}
</body>
</html>`;
}

/** 사용자가 공유시트에서 그냥 닫은 경우(취소)는 `Error('User did not share')`로 reject 된다 — 에러로 취급하지 않는다. */
export async function shareReportAsHtml(report: ReportDetail): Promise<void> {
  const html = buildReportHtml(report);
  const base64 = utf8ToBase64(html);
  try {
    await Share.open({
      url: `data:text/html;base64,${base64}`,
      type: 'text/html',
      filename: `${report.title}.html`,
      useInternalStorage: true,
    });
  } catch (error) {
    if ((error as { message?: string })?.message === 'User did not share') {
      return;
    }
    throw error;
  }
}
