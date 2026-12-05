/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ProviderErrorCategory =
  | 'aborted'
  | 'timeout'
  | 'auth_error'
  | 'invalid_model'
  | 'rate_limit'
  | 'server_error'
  | 'network_error'
  | 'empty_response'
  | 'unknown';

export interface ClassifiedProviderError {
  category: ProviderErrorCategory;
  statusCode?: number;
  retryableBeforeFirstChunk: boolean;
  failoverAllowed: boolean;
  message: string;
}

export class ProviderStreamError extends Error {
  public readonly category: ProviderErrorCategory;
  public readonly statusCode?: number;
  public readonly retryableBeforeFirstChunk: boolean;
  public readonly failoverAllowed: boolean;
  public readonly providerName: string;
  public readonly model: string;

  constructor(
    info: ClassifiedProviderError,
    providerName: string,
    model: string
  ) {
    super(info.message);
    this.name = 'ProviderStreamError';
    this.category = info.category;
    this.statusCode = info.statusCode;
    this.retryableBeforeFirstChunk = info.retryableBeforeFirstChunk;
    this.failoverAllowed = info.failoverAllowed;
    this.providerName = providerName;
    this.model = model;
  }
}

export function sanitizeErrorMessage(raw: string): string {
  return raw
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .replace(/([?&](?:key|api_key|token)=)[^&\s]+/gi, '$1[REDACTED]')
    .replace(/(gsk_|AIza|nvapi-)[A-Za-z0-9._-]+/g, '[REDACTED]')
    .slice(0, 400);
}

function extractStatusCode(error: any): number | undefined {
  const candidates = [error?.status, error?.statusCode, error?.response?.status];
  for (const val of candidates) {
    const num = Number(val);
    if (Number.isInteger(num) && num >= 400 && num <= 599) {
      return num;
    }
  }
  const msg = String(error?.message || '');
  const match = msg.match(/\b(400|401|403|404|408|429|500|502|503|504)\b/);
  if (match) {
    return Number(match[1]);
  }
  return undefined;
}

export function classifyProviderError(
  error: any,
  providerName: string,
  model: string,
  wasExternalAbort = false
): ClassifiedProviderError {
  if (error instanceof ProviderStreamError) {
    return {
      category: error.category,
      statusCode: error.statusCode,
      retryableBeforeFirstChunk: error.retryableBeforeFirstChunk,
      failoverAllowed: error.failoverAllowed,
      message: error.message,
    };
  }

  const rawMsg = sanitizeErrorMessage(String(error?.message || error || 'Unknown provider error'));
  const lower = rawMsg.toLowerCase();
  const code = String(error?.code || error?.cause?.code || '').toUpperCase();
  const statusCode = extractStatusCode(error);

  if (
    wasExternalAbort ||
    (!lower.includes('timed out') &&
      (error?.name === 'AbortError' || lower.includes('generation aborted') || lower.includes('aborted')))
  ) {
    return {
      category: 'aborted',
      retryableBeforeFirstChunk: false,
      failoverAllowed: false,
      message: 'Generation aborted',
    };
  }

  if (
    lower.includes('timed out') ||
    error?.name === 'TimeoutError' ||
    code === 'ETIMEDOUT' ||
    code === 'UND_ERR_HEADERS_TIMEOUT' ||
    code === 'UND_ERR_BODY_TIMEOUT'
  ) {
    return {
      category: 'timeout',
      statusCode: statusCode || 504,
      retryableBeforeFirstChunk: false,
      failoverAllowed: true,
      message: `${providerName} (${model}) timed out waiting for response.`,
    };
  }

  if (statusCode === 401 || statusCode === 403 || /unauthorized|forbidden|invalid api key|api key not valid/i.test(lower)) {
    return {
      category: 'auth_error',
      statusCode: statusCode || 401,
      retryableBeforeFirstChunk: false,
      failoverAllowed: true,
      message: `${providerName} (${model}) authentication failed (${statusCode || 401}).`,
    };
  }

  if (statusCode === 404 || statusCode === 400 || /model.*not found|not supported|invalid argument/i.test(lower)) {
    return {
      category: 'invalid_model',
      statusCode: statusCode || 400,
      retryableBeforeFirstChunk: false,
      failoverAllowed: true,
      message: `${providerName} (${model}) rejected request (${statusCode || 400}): ${rawMsg}`,
    };
  }

  if (statusCode === 429 || /rate limit|too many requests|quota|resource_exhausted/i.test(lower)) {
    return {
      category: 'rate_limit',
      statusCode: 429,
      retryableBeforeFirstChunk: true,
      failoverAllowed: true,
      message: `${providerName} (${model}) rate limited (429).`,
    };
  }

  if (
    (statusCode && [500, 502, 503, 504].includes(statusCode)) ||
    /unavailable|overloaded|bad gateway|internal server error|service unavailable/i.test(lower)
  ) {
    return {
      category: 'server_error',
      statusCode: statusCode || 503,
      retryableBeforeFirstChunk: true,
      failoverAllowed: true,
      message: `${providerName} (${model}) server error (${statusCode || 503}).`,
    };
  }

  if (
    statusCode === 408 ||
    ['ECONNRESET', 'ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', 'EPIPE', 'UND_ERR_CONNECT_TIMEOUT'].includes(code) ||
    /fetch failed|network|socket hang up|econnreset/i.test(lower)
  ) {
    return {
      category: 'network_error',
      statusCode: statusCode || 502,
      retryableBeforeFirstChunk: true,
      failoverAllowed: true,
      message: `${providerName} (${model}) network error: ${rawMsg}`,
    };
  }

  if (/empty stream|empty response/i.test(lower)) {
    return {
      category: 'empty_response',
      retryableBeforeFirstChunk: false,
      failoverAllowed: true,
      message: `${providerName} (${model}) returned an empty response.`,
    };
  }

  return {
    category: 'unknown',
    statusCode,
    retryableBeforeFirstChunk: false,
    failoverAllowed: true,
    message: `${providerName} (${model}) failed: ${rawMsg}`,
  };
}
