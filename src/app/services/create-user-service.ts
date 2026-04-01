import { db } from '../../infra/database';
import type { Either } from '../../shared/either';
import { makeLeft, makeRight } from '../../shared/either';
import type { CreateUserInput } from '../@types/user-type';
import { AccountProviderAlreadyLinkedError } from '../errors/account-provider-already-linked-error';
import { EmailAlreadyExistsError } from '../errors/email-already-exists-error';
import { AccountRepository } from '../repositories/account-repository';
import { UserRepository } from '../repositories/user-repository';
import { CreateGoogleAccountService } from './create-google-account-service';
import { CreateLocalAccountService } from './create-local-account-service';
import { saveGoogleProfileImage } from './save-google-profile-image';

type CreateUserSuccess = {
  userId: string;
};

type CreateUserResponse = Either<
  EmailAlreadyExistsError | AccountProviderAlreadyLinkedError,
  CreateUserSuccess
>;

//Verifica se o erro do Postgres é código 23505 (violação de constraint unique).
function isUniqueViolationError(error: unknown): error is { code: string; constraint?: string } {
  if (typeof error !== 'object' || error === null) {
    return false;
  }

  return 'code' in error && (error as { code?: string }).code === '23505';
}

function isAccountProviderUniqueConstraint(error: { constraint?: string }) {
  //garante provider + google_id não se repetam
  return error.constraint === 'accounts_provider_provider_account_id_unique';
}

export class CreateUserService {
  async execute(data: CreateUserInput): Promise<CreateUserResponse> {
    // Se for Google, prioriza busca por account com provider_account_id (GoogleID)
    if (data.provider === 'google') {
      const accountRepository = new AccountRepository();
      const googleAccount = await accountRepository.findByProviderAccountIdAndProvider(
        data.providerAccountId,
        'google',
      );
      if (googleAccount) {
        // Login normal caso vínculo já exista
        return makeRight({ userId: googleAccount.user_id });
      }
    }
    try {
      const response = await db.transaction(async (tx) => {
        const userRepository = new UserRepository(tx);
        const accountRepository = new AccountRepository(tx);
        const createLocalAccountService = new CreateLocalAccountService(accountRepository);
        const createGoogleAccountService = new CreateGoogleAccountService(accountRepository);

        const userWithSameEmail = await userRepository.findByEmail(data.email);

        const userId = userWithSameEmail
          ? userWithSameEmail.id
          : (
              await userRepository.createUser({
                name: data.name,
                email: data.email,
              })
            ).id;

        const alreadyLinkedProvider = await accountRepository.findByUserIdAndProvider(
          userId,
          data.provider,
        );

        // Se provider 'google' já está cadastrado pra esse user, apenas retorna sucesso (login)
        if (alreadyLinkedProvider && data.provider === 'google') {
          return makeRight({ userId });
        }

        if (alreadyLinkedProvider) {
          return makeLeft(new AccountProviderAlreadyLinkedError(data.provider));
        }

        if (data.provider === 'local') {
          await createLocalAccountService.execute({
            userId,
            email: data.email,
            password: data.password,
          });
        } else {
          await createGoogleAccountService.execute({
            userId,
            providerAccountId: data.providerAccountId,
          });
          // Busca imagem do Google e salva no R2 como foto de perfil
          // O campo picture deve ser passado em data (ajuste o controller/callback para enviar)
          if ('picture' in data && data.picture) {
            await saveGoogleProfileImage(userId, data.picture, tx);
          }
        }

        return makeRight({ userId });
      });

      return response;
    } catch (error) {
      if (isUniqueViolationError(error)) {
        if (isAccountProviderUniqueConstraint(error)) {
          return makeLeft(new AccountProviderAlreadyLinkedError(data.provider));
        }

        return makeLeft(new EmailAlreadyExistsError());
      }

      throw error;
    }
  }
}
