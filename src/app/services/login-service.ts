import bcrypt from 'bcrypt';
import { addDays } from 'date-fns';
import { and, eq } from 'drizzle-orm';
import { db } from '../../infra/database';
import { account } from '../../infra/database/schemas/accounts';
import type { Either } from '../../shared/either';
import { makeLeft, makeRight } from '../../shared/either';
import type { RefreshTokenPayload } from '../@types/refresh-token-payload-type';
import { InvalidCredentialsError } from '../errors/invalid-credencials-error';
import { FileRepository } from '../repositories/file-repository';
import { SessionRepository } from '../repositories/session-repository';
import { UserRepository } from '../repositories/user-repository';
import { env } from '../../env';

type LoginInput = {
  email: string;
  password: string;
  ipAddress?: string;
  userAgent?: string;
};

type LoginSuccess = {
  userId: string;
  token: string;
  refreshToken: string;
};

type LoginResponse = Either<InvalidCredentialsError, LoginSuccess>;

type SignFunction = (payload: Record<string, unknown>, options?: { expiresIn?: string }) => string;

export class LoginService {
  async execute(data: LoginInput, sign: SignFunction): Promise<LoginResponse> {
    try {
      const response = await db.transaction(async (tx) => {
        const userRepository = new UserRepository(tx);
        const fileRepository = new FileRepository(tx);
        const sessionRepository = new SessionRepository(tx);

        const userFound = await userRepository.findByEmail(data.email);

        if (!userFound) {
          return makeLeft(new InvalidCredentialsError());
        }

        // Buscar conta local
        const [localAccount] = await tx
          .select()
          .from(account)
          .where(and(eq(account.user_id, userFound.id), eq(account.provider, 'local')))
          .limit(1);

        if (!localAccount || !localAccount.password_hash) {
          return makeLeft(new InvalidCredentialsError());
        }

        // Verificar password
        const passwordMatches = await bcrypt.compare(data.password, localAccount.password_hash);

        if (!passwordMatches) {
          return makeLeft(new InvalidCredentialsError());
        }

        // Buscar arquivo/avatar
        const userFile = await fileRepository.findByUserId(userFound.id);

        // Criar sessão primeiro para obter o sessionId
        const accessTokenExpireAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutos
        const accessTokenHash = Buffer.from(Math.random().toString())
          .toString('base64')
          .substring(0, 100);

        const createdSession = await sessionRepository.createSession({
          userId: userFound.id,
          tokenHash: accessTokenHash,
          expireAt: accessTokenExpireAt,
          ipAddress: data.ipAddress,
          userAgent: data.userAgent,
        });

        // Verificação: só permite login local se email estiver verificado
        if (localAccount.provider === 'local' && !localAccount.email_verified) {
          return makeLeft(
            new InvalidCredentialsError('É necessário verificar seu e-mail antes de fazer login.'),
          );
        }

        // Gerar access token
        const accessToken = sign(
          {
            sub: userFound.id,
            name: userFound.name,
            email: userFound.email,
            avatar: userFile?.url,
          },
          { expiresIn: env.JWT_EXPIRES_IN },
        );

        // Gerar refresh token (válido por 7 dias)
        const refreshTokenPayload: RefreshTokenPayload = {
          sub: userFound.id,
          tokenId: createdSession.id,
          iat: Math.floor(Date.now() / 1000),
        };

        const refreshToken = sign(refreshTokenPayload, { expiresIn: env.REFRESH_TOKEN_EXPIRES_IN });
        const refreshTokenHash = Buffer.from(refreshToken).toString('base64').substring(0, 100);

        // Armazenar hash do refresh token na sessão
        const refreshTokenExpireAt = addDays(new Date(), 7);
        await sessionRepository.updateRefreshTokenHash(
          createdSession.id,
          refreshTokenHash,
          refreshTokenExpireAt,
        );

        return makeRight({
          userId: userFound.id,
          token: accessToken,
          refreshToken,
        });
      });

      return response;
    } catch (error) {
      throw error;
    }
  }
}
