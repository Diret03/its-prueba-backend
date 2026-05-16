import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { UserView } from '@contracts';
import { GetUserQuery } from '../impl/get-user.query';
import { UserRepository } from '../../../infrastructure/user.repository';
import { toUserView } from '../user.mapper';

@QueryHandler(GetUserQuery)
export class GetUserHandler implements IQueryHandler<GetUserQuery> {
  constructor(private readonly repo: UserRepository) {}

  async execute(query: GetUserQuery): Promise<UserView | null> {
    const row = await this.repo.findOneRaw(query.id);
    return row ? toUserView(row) : null;
  }
}
