export class InvalidTokenError extends Error {
  constructor(message = 'Token inválido ou expirado') {
    super(message);
  }
}
