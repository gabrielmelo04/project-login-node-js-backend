import { db } from '../../infra/database';
import type { Either } from '../../shared/either';
import { makeLeft, makeRight } from '../../shared/either';
import { createHashPassword } from '../../shared/utils/createHashPassword';
import { InvalidOrExpiredCodeError } from '../errors/invalid-or-expired-code-error';
import { LocalAccountRequiredError } from '../errors/local-account-required-error';
import { AccountRepository } from '../repositories/account-repository';
import { EmailVerificationRepository } from '../repositories/email-verification-repository';

type ResetPasswordWithCodeInput = {
  email: string;
  code: string;
  newPassword: string;
};

type ResetPasswordWithCodeResponse = Either<
  LocalAccountRequiredError | InvalidOrExpiredCodeError,
  null
>;

export class ResetPasswordWithCodeService {
  async execute(data: ResetPasswordWithCodeInput): Promise<ResetPasswordWithCodeResponse> {
    const response = await db.transaction(async (tx) => {
      const accountRepository = new AccountRepository(tx);
      const emailVerificationRepository = new EmailVerificationRepository(tx);

      const localAccount = await accountRepository.findByProviderAccountIdAndProvider(
        data.email,
        'local',
      );

      if (!localAccount) {
        return makeLeft(new LocalAccountRequiredError());
      }

      const validCode = await emailVerificationRepository.findLatestValidByAccountCodeAndMode(
        localAccount.id,
        data.code,
        'VP',
      );

      if (!validCode) {
        return makeLeft(new InvalidOrExpiredCodeError());
      }

      await accountRepository.updateLocalPasswordHash(
        localAccount.user_id,
        createHashPassword(data.newPassword),
      );

      await emailVerificationRepository.markAsUsedById(validCode.id);
      await emailVerificationRepository.invalidateOtherPendingByAccountMode(
        localAccount.id,
        'VP',
        validCode.id,
      );

      return makeRight(null);
    });

    return response;
  }
}
