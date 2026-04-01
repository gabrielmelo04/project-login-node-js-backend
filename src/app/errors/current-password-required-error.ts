export class CurrentPasswordRequiredError extends Error {
  constructor() {
    super('Senha atual é obrigatória para excluir conta local.');
  }
}
