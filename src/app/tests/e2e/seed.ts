import { faker } from '@faker-js/faker';
import { db } from '../../../infra/database';
import { account } from '../../../infra/database/schemas/accounts';
import { email_verification } from '../../../infra/database/schemas/email_verifications';
import { user } from '../../../infra/database/schemas/users';

export async function resetAndSeedDatabase() {
  // Limpa as tabelas na ordem correta devido a FKs
  await db.delete(email_verification);
  await db.delete(account);
  await db.delete(user);

  // Cria um usuário e conta local
  const fakeUser = {
    id: faker.string.uuid(),
    name: faker.person.fullName(),
    email: faker.internet.email(),
    created_at: new Date(),
    updated_at: new Date(),
  };
  await db.insert(user).values(fakeUser);

  const fakeAccount = {
    id: faker.string.uuid(),
    user_id: fakeUser.id,
    provider: 'local',
    provider_account_id: fakeUser.email,
    password_hash: '$2b$08$hashfake', // hash fake
    email_verified: true,
    created_at: new Date(),
  };
  await db.insert(account).values(fakeAccount);

  // Cria um código de verificação de email
  const fakeEmailVerification = {
    id: faker.string.uuid(),
    account_id: fakeAccount.id,
    code: '123456',
    mode: 'VE',
    used: false,
    expire_at: new Date(Date.now() + 60 * 60 * 1000),
    created_at: new Date(),
  };
  await db.insert(email_verification).values(fakeEmailVerification);

  return { fakeUser, fakeAccount, fakeEmailVerification };
}

if (require.main === module) {
  resetAndSeedDatabase().then(() => {
    // eslint-disable-next-line no-console
    console.log('Banco de dados de teste resetado e populado com dados fake.');
    process.exit(0);
  });
}
