import {
  PayloadTooLargeException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  detectImageType,
  ImageSignatureValidator,
  ImageSizeValidator,
  MAX_IMAGE_BYTES,
} from './image-file.validators.js';

describe('image upload validators', () => {
  it('detects image formats from their signatures', () => {
    expect(
      detectImageType(Buffer.from([0xff, 0xd8, 0xff, 0x00]))?.extension,
    ).toBe('jpg');
    expect(
      detectImageType(
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      )?.extension,
    ).toBe('png');
    expect(detectImageType(Buffer.from('RIFFxxxxWEBP'))?.extension).toBe(
      'webp',
    );
  });

  it('rejects non-image bytes regardless of the client MIME type', () => {
    const validator = new ImageSignatureValidator({});
    expect(() =>
      validator.isValid({
        mimetype: 'image/jpeg',
        size: 20,
        buffer: Buffer.from('<?php echo 1;'),
      }),
    ).toThrow(UnprocessableEntityException);
    expect(() =>
      validator.isValid({
        mimetype: 'image/jpeg',
        size: 20,
        buffer: Buffer.from('%PDF-1.7'),
      }),
    ).toThrow(UnprocessableEntityException);
  });

  it('caps uploads at 2 MB', () => {
    const validator = new ImageSizeValidator({ maxSize: MAX_IMAGE_BYTES });
    expect(
      validator.isValid({ mimetype: 'image/jpeg', size: MAX_IMAGE_BYTES }),
    ).toBe(true);
    expect(() =>
      validator.isValid({ mimetype: 'image/jpeg', size: MAX_IMAGE_BYTES + 1 }),
    ).toThrow(PayloadTooLargeException);
  });
});
