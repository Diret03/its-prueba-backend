/**
 * Patrones de mensajes Kafka compartidos entre el API Gateway y el
 * Users Microservice. Mantener un único origen de verdad evita typos
 * entre el productor (gateway) y el consumidor (microservicio).
 *
 * TODOS los patrones son request/reply: el gateway hace send() y espera
 * la respuesta (el recurso) o el error de negocio del microservicio.
 */
export const USERS_PATTERNS = {
  CREATE: 'users.create',
  UPDATE: 'users.update',
  DELETE: 'users.delete',
  FIND_ALL: 'users.findAll',
  FIND_ONE: 'users.findOne',
} as const;

export type UsersPattern = (typeof USERS_PATTERNS)[keyof typeof USERS_PATTERNS];
