import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { UserView } from '@contracts';
import { GetUserQuery } from '../impl/get-user.query';
import { UserProjectionRepository } from '../../../infrastructure/user-projection.repository';
import { toUserView } from '../user.mapper';

@QueryHandler(GetUserQuery)
export class GetUserHandler implements IQueryHandler<GetUserQuery> {
  constructor(private readonly read: UserProjectionRepository) {}

  async execute(query: GetUserQuery): Promise<UserView | null> {
    const row = await this.read.findOne(query.id);
    return row ? toUserView(row) : null;
  }
}
