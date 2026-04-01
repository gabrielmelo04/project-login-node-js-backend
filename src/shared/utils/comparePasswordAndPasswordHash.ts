import bcrypt from 'bcrypt';

export function comparePasswordAndPasswordHash(password: string, passwordHash: string): boolean {
  return bcrypt.compareSync(password, passwordHash);
}
