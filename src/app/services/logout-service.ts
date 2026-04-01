import { SessionRepository } from '../repositories/session-repository';

export class LogoutService {
  async execute(refreshToken?: string): Promise<void> {
    if (!refreshToken) {
      return;
    }

    const sessionRepository = new SessionRepository();
    const refreshTokenHash = Buffer.from(refreshToken).toString('base64').substring(0, 100);

    const session = await sessionRepository.findByRefreshTokenHash(refreshTokenHash);

    if (!session) {
      return;
    }

    await sessionRepository.revokeSessionById(session.id);
  }
}
