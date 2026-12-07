export type UserRole = 'customer' | 'staff';

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  roles: UserRole[];
  refreshHash: string | null;
}

export type SafeUser = Pick<User, 'id' | 'email' | 'roles'>;

export function toSafeUser(user: User): SafeUser {
  return { id: user.id, email: user.email, roles: [...user.roles] };
}
