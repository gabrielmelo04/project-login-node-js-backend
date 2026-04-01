export class EmailAlreadyExistsError extends Error {
  constructor() {
    super('E-mail já cadastrado, tente novamente com outro e-mail.');
  }
}
