export class InvalidCredentialsError extends Error {
  constructor(message = 'Credenciais inválidas, tente novamente.') {
    super(message);
  }
}
