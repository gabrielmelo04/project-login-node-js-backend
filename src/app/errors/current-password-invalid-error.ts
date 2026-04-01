export class CurrentPasswordInvalidError extends Error {
  constructor() {
    super('Senha atual inválida.');
  }
}
