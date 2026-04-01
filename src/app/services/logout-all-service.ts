import { SessionRepository } from '../repositories/session-repository';

export class LogoutAllService {
  async execute(userId: string): Promise<void> {
    const sessionRepository = new SessionRepository();
    await sessionRepository.revokeAllUserSessions(userId);
  }
}
