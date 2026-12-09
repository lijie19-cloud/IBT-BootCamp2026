import type { User } from './user.types.js';

export const USER_REPOSITORY = Symbol('USER_REPOSITORY');

export interface UserRepository {
  findByEmail(email: string): Promise<User | undefined>;
  findById(id: string): Promise<User | undefined>;
  create(user: Omit<User, 'id'>, id?: string): Promise<User>;
  updateRefreshHash(id: string, refreshHash: string | null): Promise<void>;
}
