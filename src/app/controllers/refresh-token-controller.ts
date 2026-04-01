import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { isLeft } from '../../shared/either';
import type { RefreshTokenPayload } from '../@types/refresh-token-payload-type';
import { InvalidRefreshTokenError } from '../errors/invalid-refresh-token-error';
import { makeRefreshToken } from '../services/factories/make-refresh-token';

const refreshTokenSchema = z.object({
  userId: z.string().uuid('User ID inválido'),
  sessionId: z.string().uuid('Session ID inválido'),
});

type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;

type JwtMethods = {
  // biome-ignore lint/suspicious/noExplicitAny: JWT module types
  verify: (token: string) => Promise<Record<string, any>>;
  sign: (payload: Record<string, unknown>, options?: { expiresIn?: string }) => string;
};

function getJwtMethods(request: FastifyRequest): JwtMethods {
  // biome-ignore lint/suspicious/noExplicitAny: JWT module is not typed
  const jwtModule: any = (request as any).jwt;
  return {
    verify: jwtModule.verify.bind(jwtModule),
    sign: jwtModule.sign.bind(jwtModule),
  };
}

export async function refreshTokenController(
  request: FastifyRequest<{
    Body: RefreshTokenInput;
  }>,
  reply: FastifyReply,
) {
  try {
    const { userId, sessionId } = request.body;

    // Buscar refresh token do cookie
    const refreshToken = request.cookies.refresh_token;

    if (!refreshToken) {
      return reply.status(401).send({
        message: 'Refresh token não encontrado',
      });
    }

    const { verify, sign } = getJwtMethods(request);

    const refreshTokenService = makeRefreshToken();
    const result = await refreshTokenService.execute(
      {
        refreshToken,
        userId,
        sessionId,
      },
      async (token: string): Promise<RefreshTokenPayload> => {
        return (await verify(token)) as RefreshTokenPayload;
      },
      sign,
    );

    if (isLeft(result)) {
      const error = result.left;
      if (error instanceof InvalidRefreshTokenError) {
        return reply.status(401).send({
          message: error.message,
        });
      }
    }

    if (!result.right) {
      return reply.status(500).send({
        message: 'Erro ao renovar token',
      });
    }

    const { accessToken, refreshToken: newRefreshToken } = result.right;

    // Atualizar access token no cookie
    reply.setCookie('auth_token', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      maxAge: 15 * 60 * 1000, // 15 minutos
    });

    // Atualizar refresh token no cookie
    reply.setCookie('refresh_token', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 dias
    });

    return reply.status(200).send({
      message: 'Token renovado com sucesso',
    });
  } catch (error) {
    console.error('Refresh token controller error:', error);
    return reply.status(500).send({
      message: 'Erro ao renovar token',
    });
  }
}
