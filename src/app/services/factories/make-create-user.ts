import { CreateUserService } from '../create-user-service';

export function makeCreateUser() {
  const createUserService = new CreateUserService();

  return createUserService;
}
