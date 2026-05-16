import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { UserView } from '@contracts';
import { GetUsersQuery } from '../impl/get-users.query';
import { UserRepository } from '../../../infrastructure/user.repository';
import { toUserView } from '../user.mapper';

@QueryHandler(GetUsersQuery)
export class GetUsersHandler implements IQueryHandler<GetUsersQuery> {
  constructor(private readonly repo: UserRepository) {}

  async execute(): Promise<UserView[]> {
    const rows = await this.repo.findAll();
    return rows.map(toUserView);
  }
}
