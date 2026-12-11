import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { Injectable } from '@nestjs/common';

export const STORAGE_SERVICE = Symbol('STORAGE_SERVICE');

export interface StorageService {
  store(key: string, contents: Buffer): Promise<void>;
  read(key: string): Promise<Buffer>;
  delete(key: string): Promise<void>;
}

export function resolveStoragePath(root: string, key: string): string {
  const absoluteRoot = resolve(root);
  const target = resolve(absoluteRoot, key);
  const pathFromRoot = relative(absoluteRoot, target);
  if (
    !pathFromRoot ||
    pathFromRoot === '..' ||
    pathFromRoot.startsWith(`..${sep}`) ||
    isAbsolute(pathFromRoot)
  ) {
    throw new Error('Storage key escapes the storage directory');
  }
  return target;
}

@Injectable()
export class LocalStorageService implements StorageService {
  private readonly root = resolve(
    process.env.UPLOADS_DIR ?? resolve(process.cwd(), 'uploads'),
  );

  async store(key: string, contents: Buffer): Promise<void> {
    const path = resolveStoragePath(this.root, key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, contents, { flag: 'wx' });
  }

  read(key: string): Promise<Buffer> {
    return readFile(resolveStoragePath(this.root, key));
  }

  async delete(key: string): Promise<void> {
    try {
      await unlink(resolveStoragePath(this.root, key));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }
}
