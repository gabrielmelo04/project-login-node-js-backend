export class InvalidRefreshTokenError extends Error {
  constructor(message: string = 'Refresh token inválido ou expirado') {
    super(message);
    this.name = 'InvalidRefreshTokenError';
  }
}
