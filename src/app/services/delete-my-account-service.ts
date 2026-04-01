import { db } from '../../infra/database';
import type { Either } from '../../shared/either';
import { makeLeft, makeRight } from '../../shared/either';
import { comparePasswordAndPasswordHash } from '../../shared/utils/comparePasswordAndPasswordHash';
import { CurrentPasswordInvalidError } from '../errors/current-password-invalid-error';
import { CurrentPasswordRequiredError } from '../errors/current-password-required-error';
import { AccountRepository } from '../repositories/account-repository';
import { UserRepository } from '../repositories/user-repository';

type DeleteMyAccountInput = {
  userId: string;
  currentPassword?: string;
};

type DeleteMyAccountResponse = Either<
  CurrentPasswordRequiredError | CurrentPasswordInvalidError | Error,
  { message: string }
>;

export class DeleteMyAccountService {
  async execute(data: DeleteMyAccountInput): Promise<DeleteMyAccountResponse> {
    const response = await db.transaction(async (tx) => {
      const accountRepository = new AccountRepository(tx);
      const userRepository = new UserRepository(tx);

      const user = await userRepository.findUserById(data.userId);

      if (!user) {
        return makeLeft(new Error('Usuário não encontrado.'));
      }

      const localAccount = await accountRepository.findByUserIdAndProvider(data.userId, 'local');

      // Para conta local, exige senha atual para exclusão.
      if (localAccount?.password_hash) {
        if (!data.currentPassword) {
          return makeLeft(new CurrentPasswordRequiredError());
        }

        const isValid = comparePasswordAndPasswordHash(
          data.currentPassword,
          localAccount.password_hash,
        );

        if (!isValid) {
          return makeLeft(new CurrentPasswordInvalidError());
        }
      }

      await userRepository.deleteById(data.userId);

      return makeRight({ message: 'Conta excluída com sucesso.' });
    });

    return response;
  }
}
