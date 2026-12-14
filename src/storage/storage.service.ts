import { mkdir, readFile, readdir, stat, unlink, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { Injectable } from '@nestjs/common';
import { appConfig } from '../config/configuration.js';

export const STORAGE_SERVICE = Symbol('STORAGE_SERVICE');

export interface StorageService {
  store(key: string, contents: Buffer): Promise<void>;
  read(key: string): Promise<Buffer>;
  delete(key: string): Promise<void>;
  listKeys?(): Promise<Array<{ key: string; modifiedAt: number }>>;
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
  private readonly root = resolve(appConfig.uploadsDir);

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

  async listKeys(): Promise<Array<{ key: string; modifiedAt: number }>> {
    const files: Array<{ key: string; modifiedAt: number }> = [];
    const visit = async (directory: string): Promise<void> => {
      let entries;
      try {
        entries = await readdir(directory, { withFileTypes: true });
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return;
        throw error;
      }
      for (const entry of entries) {
        const absolute = resolve(directory, entry.name);
        if (entry.isDirectory()) await visit(absolute);
        else if (entry.isFile()) {
          const details = await stat(absolute);
          files.push({ key: relative(this.root, absolute).split(sep).join('/'), modifiedAt: details.mtimeMs });
        }
      }
    };
    await visit(this.root);
    return files;
  }
}
