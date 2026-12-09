export type UserRole = 'customer' | 'staff' | 'courier' | 'restaurant';

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  roles: UserRole[];
  restaurantId?: number;
  refreshHash: string | null;
}

export type SafeUser = Pick<User, 'id' | 'email' | 'roles' | 'restaurantId'>;

export function toSafeUser(user: User): SafeUser {
  return {
    id: user.id,
    email: user.email,
    roles: [...user.roles],
    ...(user.restaurantId === undefined ? {} : { restaurantId: user.restaurantId }),
  };
}
