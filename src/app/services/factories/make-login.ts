import { LoginService } from '../login-service';

export function makeLogin() {
  const loginService = new LoginService();
  return loginService;
}
