import { randomUUID } from 'node:crypto';
import type { User } from './user.types.js';
import type { UserRepository } from './user.repository.js';

export class InMemoryUserRepository implements UserRepository {
  private readonly users = new Map<string, User>();
  private readonly idsByEmail = new Map<string, string>();

  async findByEmail(email: string): Promise<User | undefined> {
    const id = this.idsByEmail.get(email.toLowerCase());
    return id ? this.findById(id) : undefined;
  }

  async findById(id: string): Promise<User | undefined> {
    const user = this.users.get(id);
    return user ? { ...user, roles: [...user.roles] } : undefined;
  }

  async create(user: Omit<User, 'id'>): Promise<User> {
    const email = user.email.toLowerCase();
    if (this.idsByEmail.has(email)) throw new Error('User already exists');
    const created: User = { ...user, email, id: randomUUID(), roles: [...user.roles] };
    this.users.set(created.id, created);
    this.idsByEmail.set(email, created.id);
    return { ...created, roles: [...created.roles] };
  }

  async updateRefreshHash(id: string, refreshHash: string | null): Promise<void> {
    const user = this.users.get(id);
    if (user) user.refreshHash = refreshHash;
  }
}
