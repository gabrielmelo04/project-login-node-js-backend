import { eq } from 'drizzle-orm';
import { db } from '../../infra/database';
import { user } from '../../infra/database/schemas/users';
import type { CreateUserRepositoryInput } from './../@types/user-type';

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type DbExecutor = typeof db | Tx; // Permite usar tanto o db direto quanto o executor da transação

export class UserRepository {
  constructor(private readonly executor: DbExecutor = db) {}

  async createUser(data: CreateUserRepositoryInput) {
    const [createdUser] = await this.executor.insert(user).values(data).returning();
    return createdUser;
  }

  async findByEmail(email: string) {
    const [foundUser] = await this.executor
      .select()
      .from(user)
      .where(eq(user.email, email))
      .limit(1);

    return foundUser ?? null;
  }

  async findUserById(userId: string) {
    const [foundUser] = await this.executor.select().from(user).where(eq(user.id, userId)).limit(1);

    return foundUser ?? null;
  }

  async deleteById(userId: string) {
    const [deletedUser] = await this.executor
      .delete(user)
      .where(eq(user.id, userId))
      .returning({ id: user.id });

    return deletedUser ?? null;
  }
}
