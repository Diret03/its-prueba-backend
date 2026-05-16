/**
 * Patrones de mensajes Kafka compartidos entre el API Gateway y el
 * Users Microservice. Mantener un único origen de verdad evita typos
 * entre el productor (gateway) y el consumidor (microservicio).
 *
 * Escrituras  -> el gateway hace emit()  (evento, fire-and-forget)
 * Lecturas    -> el gateway hace send()  (request/reply)
 */
export const USERS_PATTERNS = {
  // Escrituras (eventos de comando)
  CREATE: 'users.create',
  UPDATE: 'users.update',
  DELETE: 'users.delete',
  // Lecturas (request/reply)
  FIND_ALL: 'users.findAll',
  FIND_ONE: 'users.findOne',
} as const;

export type UsersPattern = (typeof USERS_PATTERNS)[keyof typeof USERS_PATTERNS];
