/** Forma del usuario expuesta hacia el exterior (API REST y app móvil). */
export interface UserView {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Payload del evento Kafka users.create */
export interface CreateUserMessage {
  firstName: string;
  lastName: string;
  email: string;
}

/** Payload del evento Kafka users.update */
export interface UpdateUserMessage {
  id: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  isActive?: boolean;
}

/** Payload del evento Kafka users.delete */
export interface DeleteUserMessage {
  id: string;
}

/** Payload del request users.findOne */
export interface FindOneMessage {
  id: string;
}
