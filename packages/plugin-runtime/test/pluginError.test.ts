import { describe, expect, it } from 'vitest';
import * as pluginError from '../src/plugins/shims/pluginError.js';
import { PluginError } from '../src/types/constants.js';

const {
  assertNoChallenge,
  checkResponse,
  createPluginError,
  httpError,
  isChallengeHtml,
  isPluginError,
} = pluginError;

const response = (status: number, url = 'https://novels.test/x') => {
  const res = new Response('', { status });
  Object.defineProperty(res, 'url', { value: url });
  return res;
};

describe('@libs/pluginError shim', () => {
  it('creates errors carrying a code, status and url', () => {
    const error = createPluginError(PluginError.NotFound, {
      status: 404,
      url: 'https://novels.test/x',
    });
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('PluginError');
    expect(error.message).toBe(PluginError.NotFound);
    expect(error).toMatchObject({ status: 404, url: 'https://novels.test/x' });
    expect(isPluginError(error)).toBe(true);
    expect(isPluginError(new Error('plain'))).toBe(false);
  });

  it('maps HTTP statuses to codes', () => {
    expect(httpError(403).code).toBe(PluginError.Cloudflare);
    expect(httpError(429).code).toBe(PluginError.RateLimited);
    const other = httpError(500);
    expect(other.code).toBe(PluginError.NetworkError);
    expect(other.message).toContain('(500)');
  });

  it('checks responses', () => {
    const ok = response(200);
    expect(checkResponse(ok)).toBe(ok);
    const missing = response(404);
    expect(checkResponse(missing, { search: true })).toBe(missing);
    expect(() =>
      checkResponse(missing, { notFoundCode: PluginError.NovelNotFound }),
    ).toThrow(PluginError.NovelNotFound);
    expect(() => checkResponse(response(429))).toThrow(PluginError.RateLimited);
  });

  it('detects challenge pages', () => {
    expect(isChallengeHtml('<title>Just a moment...</title>')).toBe(true);
    expect(isChallengeHtml('<title>Chapter 1</title>')).toBe(false);
    expect(
      isChallengeHtml('', 'https://novels.test/a', 'https://other.test/b'),
    ).toBe(true);
    expect(() =>
      assertNoChallenge('<title>Attention Required! | Cloudflare</title>'),
    ).toThrow(PluginError.Captcha);
  });
});
