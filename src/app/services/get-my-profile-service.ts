import type { Either } from '../../shared/either';
import { makeLeft, makeRight } from '../../shared/either';
import { AccountRepository } from '../repositories/account-repository';
import { FileRepository } from '../repositories/file-repository';
import { UserRepository } from '../repositories/user-repository';

type ProfileOutput = {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  providers: Array<'local' | 'google'>;
  createdAt: Date;
};

type GetMyProfileResponse = Either<Error, ProfileOutput>;

export class GetMyProfileService {
  async execute(userId: string): Promise<GetMyProfileResponse> {
    const userRepository = new UserRepository();
    const fileRepository = new FileRepository();
    const accountRepository = new AccountRepository();

    const user = await userRepository.findUserById(userId);

    if (!user) {
      return makeLeft(new Error('Usuário não encontrado.'));
    }

    const [file, accounts] = await Promise.all([
      fileRepository.findByUserId(user.id),
      accountRepository.listByUserId(user.id),
    ]);

    return makeRight({
      id: user.id,
      name: user.name,
      email: user.email,
      avatar: file?.url,
      providers: accounts.map((account) => account.provider),
      createdAt: user.created_at,
    });
  }
}
