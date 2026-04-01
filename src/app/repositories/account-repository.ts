import { and, eq } from 'drizzle-orm';
import { db } from '../../infra/database';
import { account } from '../../infra/database/schemas/accounts';
import type { CreateAccountInput } from './../@types/account-type';

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type DbExecutor = typeof db | Tx; // Permite usar tanto o db direto quanto o executor da transação

export class AccountRepository {
  constructor(private readonly executor: DbExecutor = db) {}

  async findByUserIdAndProvider(userId: string, provider: CreateAccountInput['provider']) {
    const [foundAccount] = await this.executor
      .select()
      .from(account)
      .where(and(eq(account.user_id, userId), eq(account.provider, provider)))
      .limit(1);

    return foundAccount ?? null;
  }

  async findByProviderAccountIdAndProvider(
    providerAccountId: string,
    provider: CreateAccountInput['provider'],
  ) {
    const [foundAccount] = await this.executor
      .select()
      .from(account)
      .where(
        and(eq(account.provider_account_id, providerAccountId), eq(account.provider, provider)),
      )
      .limit(1);

    return foundAccount ?? null;
  }

  async createAccount(data: CreateAccountInput) {
    const [createdAccount] = await this.executor
      .insert(account)
      .values({
        user_id: data.userId,
        provider: data.provider,
        provider_account_id: data.providerAccountId,
        password_hash: data.passwordHash ? data.passwordHash : null,
      })
      .returning();
    return createdAccount;
  }

  async listByUserId(userId: string) {
    return this.executor
      .select({ provider: account.provider, createdAt: account.created_at })
      .from(account)
      .where(eq(account.user_id, userId));
  }

  async updateLocalPasswordHash(userId: string, passwordHash: string) {
    const [updatedAccount] = await this.executor
      .update(account)
      .set({ password_hash: passwordHash })
      .where(and(eq(account.user_id, userId), eq(account.provider, 'local')))
      .returning();

    return updatedAccount ?? null;
  }

  async markEmailAsVerified(accountId: string) {
    const [updatedAccount] = await this.executor
      .update(account)
      .set({ email_verified: true })
      .where(eq(account.id, accountId))
      .returning();

    return updatedAccount ?? null;
  }
}
