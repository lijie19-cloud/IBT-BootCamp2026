import { randomUUID } from 'node:crypto';
import { Injectable, OnModuleInit } from '@nestjs/common';
import * as argon2 from 'argon2';
import type { User } from './user.types.js';
import type { UserRepository } from './user.repository.js';
import { AUTHZ_SEED_USERS } from './users.seed.js';
import { appConfig } from '../config/configuration.js';

@Injectable()
export class InMemoryUserRepository implements UserRepository, OnModuleInit {
  private readonly users = new Map<string, User>();
  private readonly idsByEmail = new Map<string, string>();

  async onModuleInit(): Promise<void> {
    if (appConfig.isProduction) return;
    await this.seedFixtures();
  }

  async seedFixtures(): Promise<void> {
    for (const fixture of AUTHZ_SEED_USERS) {
      if (await this.findByEmail(fixture.email)) continue;
      // Low-cost hashes are for synthetic local/test fixtures only. Real user
      // passwords continue to use AuthService's production Argon2id settings.
      const passwordHash = await argon2.hash(fixture.password, {
        type: argon2.argon2id,
        memoryCost: 8192,
        timeCost: 1,
        parallelism: 1,
      });
      await this.create({
        email: fixture.email,
        passwordHash,
        roles: fixture.roles,
        ...(fixture.restaurantId === undefined ? {} : { restaurantId: fixture.restaurantId }),
        refreshHash: null,
      }, fixture.id);
    }
  }

  async findByEmail(email: string): Promise<User | undefined> {
    const id = this.idsByEmail.get(email.toLowerCase());
    return id ? this.findById(id) : undefined;
  }

  async findById(id: string): Promise<User | undefined> {
    const user = this.users.get(id);
    return user ? { ...user, roles: [...user.roles] } : undefined;
  }

  async create(user: Omit<User, 'id'>, id: string = randomUUID()): Promise<User> {
    const email = user.email.toLowerCase();
    if (this.idsByEmail.has(email)) throw new Error('User already exists');
    const created: User = { ...user, email, id, roles: [...user.roles] };
    this.users.set(created.id, created);
    this.idsByEmail.set(email, created.id);
    return { ...created, roles: [...created.roles] };
  }

  async updateRefreshHash(id: string, refreshHash: string | null): Promise<void> {
    const user = this.users.get(id);
    if (user) user.refreshHash = refreshHash;
  }
}
