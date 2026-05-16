import { UserView } from '@contracts';
import { UserProjectionOrmEntity } from '../../infrastructure/user-projection.orm-entity';

/** Modelo de lectura (READ DB) -> vista pública. */
export function toUserView(row: UserProjectionOrmEntity): UserView {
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
