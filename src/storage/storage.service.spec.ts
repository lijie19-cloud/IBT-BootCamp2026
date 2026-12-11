import { resolveStoragePath } from './storage.service.js';

describe('storage path assertion', () => {
  it('resolves a key inside the configured root', () => {
    expect(resolveStoragePath('C:/uploads', 'image.webp')).toBe(
      'C:\\uploads\\image.webp',
    );
  });

  it('rejects keys that escape the root', () => {
    expect(() => resolveStoragePath('C:/uploads', '../outside.webp')).toThrow(
      'escapes the storage directory',
    );
    expect(() =>
      resolveStoragePath('C:/uploads', 'nested/../../outside.webp'),
    ).toThrow('escapes the storage directory');
  });
});
