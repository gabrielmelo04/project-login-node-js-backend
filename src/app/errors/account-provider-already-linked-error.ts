type AccountProvider = 'local' | 'google';

export class AccountProviderAlreadyLinkedError extends Error {
  constructor(provider: AccountProvider) {
    super(`A conta com provider "${provider}" já está vinculada para este usuário.`);
  }
}
