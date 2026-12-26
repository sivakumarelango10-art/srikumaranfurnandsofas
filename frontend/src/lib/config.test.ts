import { describe, expect, it } from 'vitest';
import { resolveBackendUrl } from './config';

describe('resolveBackendUrl', () => {
  it('drops a trailing slash', () => {
    expect(resolveBackendUrl('https://backend.test/')).toBe('https://backend.test');
  });

  it.each([undefined, ''])('names both settings when the address is %j', (address) => {
    expect(() => resolveBackendUrl(address)).toThrow(/BACKEND_URL/);
    expect(() => resolveBackendUrl(address)).toThrow(/NEXT_PUBLIC_USE_SAMPLE_DATA/);
  });

  it.each(['localhost:4000', 'ftp://backend.test', 'not a url'])('rejects %s', (address) => {
    expect(() => resolveBackendUrl(address)).toThrow(/http/);
  });
});
