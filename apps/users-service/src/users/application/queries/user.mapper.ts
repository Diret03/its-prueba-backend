import { UserView } from '@contracts';
import { UserOrmEntity } from '../../infrastructure/user.orm-entity';

/** Proyección read-model: entidad de persistencia -> vista pública (CQRS). */
export function toUserView(row: UserOrmEntity): UserView {
  return {
    id: row.id,
    firstName: row.firstName,
    lastName: row.lastName,
    email: row.email,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
