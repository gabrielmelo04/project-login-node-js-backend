export class LocalAccountRequiredError extends Error {
  constructor() {
    super('Ação permitida apenas para conta local.');
  }
}
