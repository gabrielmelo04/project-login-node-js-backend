import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { isLeft } from '../../shared/either';
import type { RefreshTokenPayload } from '../@types/refresh-token-payload-type';
import { InvalidRefreshTokenError } from '../errors/invalid-refresh-token-error';
import { makeRefreshToken } from '../services/factories/make-refresh-token';

// No request body required for refresh. Info extracted from refresh_token cookie.
// Zod schema removed.

type JwtMethods = {
  // biome-ignore lint/suspicious/noExplicitAny: JWT module types
  verify: (token: string) => Promise<RefreshTokenPayload>;
  sign: (payload: Record<string, unknown>, options?: { expiresIn?: string }) => string;
};

function getJwtMethods(request: FastifyRequest): JwtMethods {
  // biome-ignore lint/suspicious/noExplicitAny: JWT module is not typed
  // Use Fastify's server instance to access jwt
  const jwtModule: any = (request.server as any).jwt;
  return {
    verify: jwtModule.verify.bind(jwtModule),
    sign: jwtModule.sign.bind(jwtModule),
  };
}

export async function refreshTokenController(request: FastifyRequest, reply: FastifyReply) {
  try {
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
      },
      verify, // Decoding and type enforcement handled in service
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
      secure: false,
      sameSite: 'strict',
      path: '/',
      maxAge: 15 * 60, // 15 minutos (seconds!)
    });

    console.log('Auth/Refresh -> Refresh Token:', refreshToken); // Log para debug, remova em produção

    // Atualizar refresh token no cookie
    reply.setCookie('refresh_token', newRefreshToken, {
      httpOnly: true,
      secure: false,
      sameSite: 'strict',
      path: '/',
      maxAge: 7 * 24 * 60 * 60, // 7 dias (seconds!)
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
