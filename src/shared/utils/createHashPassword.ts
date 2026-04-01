import bcrypt from 'bcrypt';
import { env } from '../../env';

export function createHashPassword(password: string): string {
  const saltRounds = env.SALT_ROUNDS; // Você pode ajustar o número de rounds conforme necessário
  const hash = bcrypt.hashSync(password, saltRounds);
  return hash;
}
