import { eq } from 'drizzle-orm';
import { db } from '../../infra/database';
import { session } from '../../infra/database/schemas/sessions';

type CreateSessionInput = {
  userId: string;
  tokenHash: string;
  expireAt: Date;
  ipAddress?: string;
  userAgent?: string;
};

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type DbExecutor = typeof db | Tx;

export class SessionRepository {
  constructor(private readonly executor: DbExecutor = db) {}

  async createSession(data: CreateSessionInput) {
    const [createdSession] = await this.executor
      .insert(session)
      .values({
        user_id: data.userId,
        token_hash: data.tokenHash,
        expire_at: data.expireAt,
        ip_address: data.ipAddress,
        user_agent: data.userAgent,
      })
      .returning();

    return createdSession;
  }

  async findById(sessionId: string) {
    const [sessionRecord] = await this.executor
      .select()
      .from(session)
      .where(eq(session.id, sessionId))
      .limit(1);

    return sessionRecord;
  }

  async updateRefreshTokenHash(sessionId: string, refreshTokenHash: string, expiresAt: Date) {
    const [updated] = await this.executor
      .update(session)
      .set({
        replaced_by_token: refreshTokenHash,
        expire_at: expiresAt,
      })
      .where(eq(session.id, sessionId))
      .returning();

    return updated;
  }

  async findByRefreshTokenHash(refreshTokenHash: string) {
    const [sessionRecord] = await this.executor
      .select()
      .from(session)
      .where(eq(session.replaced_by_token, refreshTokenHash))
      .limit(1);

    return sessionRecord;
  }

  async revokeAllUserSessions(userId: string) {
    await this.executor.update(session).set({ revoked: true }).where(eq(session.user_id, userId));
  }

  async revokeSessionById(sessionId: string) {
    const [updated] = await this.executor
      .update(session)
      .set({ revoked: true })
      .where(eq(session.id, sessionId))
      .returning();

    return updated ?? null;
  }

  async updateLastUsedAt(sessionId: string) {
    const [updated] = await this.executor
      .update(session)
      .set({ last_used_at: new Date() })
      .where(eq(session.id, sessionId))
      .returning();

    return updated;
  }
}
