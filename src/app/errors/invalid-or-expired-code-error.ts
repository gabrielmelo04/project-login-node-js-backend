export class InvalidOrExpiredCodeError extends Error {
  constructor() {
    super('Código inválido ou expirado.');
  }
}
