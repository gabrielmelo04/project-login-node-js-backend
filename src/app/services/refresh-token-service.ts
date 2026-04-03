import { env } from '../../env';
import { db } from '../../infra/database';
import type { Either } from '../../shared/either';
import { makeLeft, makeRight } from '../../shared/either';
import type { RefreshTokenPayload } from '../@types/refresh-token-payload-type';
import { InvalidRefreshTokenError } from '../errors/invalid-refresh-token-error';
import { FileRepository } from '../repositories/file-repository';
import { SessionRepository } from '../repositories/session-repository';
import { UserRepository } from '../repositories/user-repository';

type RefreshTokenInput = {
  refreshToken: string;
  // userId and sessionId are now extracted directly from the token payload
};

type RefreshTokenSuccess = {
  accessToken: string;
  refreshToken: string;
};

type RefreshTokenResponse = Either<InvalidRefreshTokenError, RefreshTokenSuccess>;

type VerifyFunction = (token: string) => Promise<RefreshTokenPayload>;
type SignFunction = (payload: Record<string, unknown>, options?: { expiresIn?: string }) => string;

export class RefreshTokenService {
  async execute(
    data: RefreshTokenInput,
    verify: VerifyFunction,
    sign: SignFunction,
  ): Promise<RefreshTokenResponse> {
    try {
      const response = await db.transaction(async (tx) => {
        const userRepository = new UserRepository(tx);
        const fileRepository = new FileRepository(tx);
        const sessionRepository = new SessionRepository(tx);

        // Verificar se a sessão existe
        const payload = await verify(data.refreshToken);
        const userId = payload.sub;
        const sessionId = payload.tokenId;

        const sessionRecord = await sessionRepository.findById(sessionId);
        if (!sessionRecord) {
          return makeLeft(new InvalidRefreshTokenError('Sessão não encontrada'));
        }

        // Verificar se a sessão foi revogada
        if (sessionRecord.revoked) {
          return makeLeft(new InvalidRefreshTokenError('Sessão foi revogada'));
        }

        // Verificar se a sessão expirou
        if (new Date() > sessionRecord.expire_at) {
          return makeLeft(new InvalidRefreshTokenError('Sessão expirada'));
        }

        // Verificar o hash do refresh token
        const refreshTokenHash = Buffer.from(data.refreshToken)
          .toString('base64')
          .substring(0, 100);

        if (sessionRecord.replaced_by_token !== refreshTokenHash) {
          // Possível token theft - revogar todas as sessões do usuário
          await sessionRepository.revokeAllUserSessions(userId);
          return makeLeft(
            new InvalidRefreshTokenError('Token inválido - todas as sessões foram revogadas'),
          );
        }

        // Verificar o payload do refresh token
        try {
          const payload = await verify(data.refreshToken);

          if (payload.sub !== userId || payload.tokenId !== sessionId) {
            await sessionRepository.revokeAllUserSessions(userId);
            return makeLeft(
              new InvalidRefreshTokenError('Token inválido - todas as sessões foram revogadas'),
            );
          }
        } catch {
          await sessionRepository.revokeAllUserSessions(userId);
          return makeLeft(
            new InvalidRefreshTokenError(
              'Token expirado ou inválido - todas as sessões foram revogadas',
            ),
          );
        }

        // Buscar dados do usuário
        const userFound = await userRepository.findUserById(userId);
        if (!userFound) {
          return makeLeft(new InvalidRefreshTokenError('Usuário não encontrado'));
        }

        // Buscar arquivo/avatar
        const userFile = await fileRepository.findByUserId(userFound.id);

        // Gerar novo access token
        const newAccessToken = sign(
          {
            sub: userFound.id,
            name: userFound.name,
            email: userFound.email,
            avatar: userFile?.url,
          },
          { expiresIn: env.JWT_EXPIRES_IN },
        );

        // Gerar novo refresh token
        const newRefreshToken = sign(
          {
            sub: userFound.id,
            tokenId: sessionId,
            iat: Math.floor(Date.now() / 1000),
          },
          { expiresIn: env.REFRESH_TOKEN_EXPIRES_IN },
        );

        const newRefreshTokenHash = Buffer.from(newRefreshToken)
          .toString('base64')
          .substring(0, 100);

        // Atualizar sessão com novo refresh token hash
        const refreshTokenExpireAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 dias
        await sessionRepository.updateRefreshTokenHash(
          sessionId,
          newRefreshTokenHash,
          refreshTokenExpireAt,
        );

        // Atualizar last_used_at
        await sessionRepository.updateLastUsedAt(sessionId);

        return makeRight({
          accessToken: newAccessToken,
          refreshToken: newRefreshToken,
        });
      });

      return response;
    } catch (error) {
      throw error;
    }
  }
}
