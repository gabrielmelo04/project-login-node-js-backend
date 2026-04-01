import type { Either } from '../../shared/either';
import { makeLeft, makeRight } from '../../shared/either';
import { comparePasswordAndPasswordHash } from '../../shared/utils/comparePasswordAndPasswordHash';
import { createHashPassword } from '../../shared/utils/createHashPassword';
import { CurrentPasswordInvalidError } from '../errors/current-password-invalid-error';
import { LocalAccountRequiredError } from '../errors/local-account-required-error';
import { SamePasswordNotAllowedError } from '../errors/same-password-not-allowed-error';
import { AccountRepository } from '../repositories/account-repository';

type ChangeMyPasswordInput = {
  userId: string;
  currentPassword: string;
  newPassword: string;
};

type ChangeMyPasswordResponse = Either<
  CurrentPasswordInvalidError | LocalAccountRequiredError | SamePasswordNotAllowedError,
  { message: string }
>;

export class ChangeMyPasswordService {
  async execute(data: ChangeMyPasswordInput): Promise<ChangeMyPasswordResponse> {
    const accountRepository = new AccountRepository();

    const localAccount = await accountRepository.findByUserIdAndProvider(data.userId, 'local');

    if (!localAccount || !localAccount.password_hash) {
      return makeLeft(new LocalAccountRequiredError());
    }

    const isCurrentPasswordValid = comparePasswordAndPasswordHash(
      data.currentPassword,
      localAccount.password_hash,
    );

    if (!isCurrentPasswordValid) {
      return makeLeft(new CurrentPasswordInvalidError());
    }

    const isSamePassword = comparePasswordAndPasswordHash(
      data.newPassword,
      localAccount.password_hash,
    );

    if (isSamePassword) {
      return makeLeft(new SamePasswordNotAllowedError());
    }

    const newPasswordHash = createHashPassword(data.newPassword);

    await accountRepository.updateLocalPasswordHash(data.userId, newPasswordHash);

    return makeRight({ message: 'Senha alterada com sucesso.' });
  }
}
