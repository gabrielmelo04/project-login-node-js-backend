import type { AccountRepository } from '../repositories/account-repository';

type CreateGoogleAccountInput = {
  userId: string;
  providerAccountId: string;
};

export class CreateGoogleAccountService {
  constructor(private readonly accountRepository: AccountRepository) {}

  async execute(data: CreateGoogleAccountInput) {
    return this.accountRepository.createAccount({
      userId: data.userId,
      provider: 'google',
      providerAccountId: data.providerAccountId,
    });
  }
}
