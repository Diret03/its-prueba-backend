import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { UserView } from '@contracts';
import { GetUsersQuery } from '../impl/get-users.query';
import { UserProjectionRepository } from '../../../infrastructure/user-projection.repository';
import { toUserView } from '../user.mapper';

@QueryHandler(GetUsersQuery)
export class GetUsersHandler implements IQueryHandler<GetUsersQuery> {
  constructor(private readonly read: UserProjectionRepository) {}

  async execute(): Promise<UserView[]> {
    const rows = await this.read.findAll();
    return rows.map(toUserView);
  }
}
