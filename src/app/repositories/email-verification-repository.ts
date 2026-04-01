import { and, desc, eq, gt, ne } from 'drizzle-orm';
import { db } from '../../infra/database';
import { email_verification } from '../../infra/database/schemas/email_verifications';

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type DbExecutor = typeof db | Tx;

type CreateEmailVerificationInput = {
  accountId: string;
  code: string;
  mode: 'VE' | 'VP';
  expireAt: Date;
};

export class EmailVerificationRepository {
  constructor(private readonly executor: DbExecutor = db) {}

  async create(data: CreateEmailVerificationInput) {
    const [createdVerification] = await this.executor
      .insert(email_verification)
      .values({
        account_id: data.accountId,
        code: data.code,
        mode: data.mode,
        expire_at: data.expireAt,
      })
      .returning();

    return createdVerification;
  }

  async invalidatePreviousPendingByAccountAndMode(accountId: string, mode: 'VE' | 'VP') {
    await this.executor
      .update(email_verification)
      .set({ used: true })
      .where(
        and(
          eq(email_verification.account_id, accountId),
          eq(email_verification.mode, mode),
          eq(email_verification.used, false),
        ),
      );
  }

  async findLatestValidByAccountCodeAndMode(accountId: string, code: string, mode: 'VE' | 'VP') {
    const [foundCode] = await this.executor
      .select()
      .from(email_verification)
      .where(
        and(
          eq(email_verification.account_id, accountId),
          eq(email_verification.code, code),
          eq(email_verification.mode, mode),
          eq(email_verification.used, false),
          gt(email_verification.expire_at, new Date()),
        ),
      )
      .orderBy(desc(email_verification.created_at))
      .limit(1);

    return foundCode ?? null;
  }

  async markAsUsedById(id: string) {
    const [updatedVerification] = await this.executor
      .update(email_verification)
      .set({ used: true })
      .where(eq(email_verification.id, id))
      .returning();

    return updatedVerification ?? null;
  }

  async invalidateOtherPendingByAccountMode(
    accountId: string,
    mode: 'VE' | 'VP',
    currentId: string,
  ) {
    await this.executor
      .update(email_verification)
      .set({ used: true })
      .where(
        and(
          eq(email_verification.account_id, accountId),
          eq(email_verification.mode, mode),
          eq(email_verification.used, false),
          ne(email_verification.id, currentId),
        ),
      );
  }
}
