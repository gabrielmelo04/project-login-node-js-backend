import { RefreshTokenService } from '../refresh-token-service';

export function makeRefreshToken() {
  const refreshTokenService = new RefreshTokenService();
  return refreshTokenService;
}
