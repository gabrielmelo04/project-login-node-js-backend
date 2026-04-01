import type { FastifyReply, FastifyRequest } from 'fastify';
import { LogoutService } from '../services/logout-service';

function clearAuthCookies(reply: FastifyReply) {
  reply.clearCookie('auth_token', {
    path: '/',
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
  });

  reply.clearCookie('refresh_token', {
    path: '/',
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
  });
}

export async function logoutController(request: FastifyRequest, reply: FastifyReply) {
  try {
    const refreshToken = request.cookies.refresh_token;

    const logoutService = new LogoutService();
    await logoutService.execute(refreshToken);

    clearAuthCookies(reply);

    return reply.status(200).send({
      message: 'Logout realizado com sucesso.',
    });
  } catch {
    // Endpoint idempotente: mesmo com erro, remove cookies e responde sucesso.
    clearAuthCookies(reply);

    return reply.status(200).send({
      message: 'Logout realizado com sucesso.',
    });
  }
}
