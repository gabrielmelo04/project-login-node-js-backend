import { db } from '../../infra/database';
import type { Either } from '../../shared/either';
import { makeLeft, makeRight } from '../../shared/either';
import { InvalidOrExpiredCodeError } from '../errors/invalid-or-expired-code-error';
import { LocalAccountRequiredError } from '../errors/local-account-required-error';
import { AccountRepository } from '../repositories/account-repository';
import { EmailVerificationRepository } from '../repositories/email-verification-repository';

type VerifyEmailCodeInput = {
  email: string;
  code: string;
};

type VerifyEmailCodeResponse = Either<LocalAccountRequiredError | InvalidOrExpiredCodeError, null>;

export class VerifyEmailCodeService {
  async execute(data: VerifyEmailCodeInput): Promise<VerifyEmailCodeResponse> {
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
        'VE',
      );

      if (!validCode) {
        return makeLeft(new InvalidOrExpiredCodeError());
      }

      await emailVerificationRepository.markAsUsedById(validCode.id);
      await emailVerificationRepository.invalidateOtherPendingByAccountMode(
        localAccount.id,
        'VE',
        validCode.id,
      );
      await accountRepository.markEmailAsVerified(localAccount.id);

      return makeRight(null);
    });

    return response;
  }
}
