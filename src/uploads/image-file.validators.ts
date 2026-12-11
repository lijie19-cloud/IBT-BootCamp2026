import {
  FileValidator,
  PayloadTooLargeException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { IFile } from '@nestjs/common/pipes/file/interfaces/file.interface.js';

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export type DetectedImage = {
  extension: 'jpg' | 'png' | 'webp';
  mimeType: string;
};

export function detectImageType(buffer: Buffer): DetectedImage | undefined {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return { extension: 'jpg', mimeType: 'image/jpeg' };
  }
  if (
    buffer.length >= 8 &&
    buffer
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return { extension: 'png', mimeType: 'image/png' };
  }
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return { extension: 'webp', mimeType: 'image/webp' };
  }
  return undefined;
}

export class ImageSizeValidator extends FileValidator<{ maxSize: number }> {
  isValid(file?: IFile): boolean {
    if (!file || file.size <= this.validationOptions.maxSize) return true;
    throw new PayloadTooLargeException(
      `Image must be no larger than ${this.validationOptions.maxSize} bytes`,
    );
  }

  buildErrorMessage(): string {
    return `Image must be no larger than ${this.validationOptions.maxSize} bytes`;
  }
}

export class ImageSignatureValidator extends FileValidator<
  Record<string, never>
> {
  isValid(file?: IFile): boolean {
    if (file?.buffer && detectImageType(file.buffer)) return true;
    throw new UnprocessableEntityException(
      'File contents are not a supported JPEG, PNG, or WebP image',
    );
  }

  buildErrorMessage(): string {
    return 'File contents are not a supported JPEG, PNG, or WebP image';
  }
}
