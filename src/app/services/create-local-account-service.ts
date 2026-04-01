import { createHashPassword } from '../../shared/utils/createHashPassword';
import type { AccountRepository } from '../repositories/account-repository';

type CreateLocalAccountInput = {
  userId: string;
  email: string;
  password: string;
};

export class CreateLocalAccountService {
  constructor(private readonly accountRepository: AccountRepository) {}

  async execute(data: CreateLocalAccountInput) {
    return this.accountRepository.createAccount({
      userId: data.userId,
      provider: 'local',
      providerAccountId: data.email,
      passwordHash: createHashPassword(data.password),
    });
  }
}
