export class UpdateUserCommand {
  constructor(
    public readonly id: string,
    public readonly changes: {
      firstName?: string;
      lastName?: string;
      email?: string;
      isActive?: boolean;
    },
  ) {}
}
