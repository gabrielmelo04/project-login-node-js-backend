import type { FastifyReply, FastifyRequest } from 'fastify';
import { LogoutAllService } from '../services/logout-all-service';
import { extractUserIdFromToken, verifyToken } from '../../shared/utils/verify-token';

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

export async function logoutAllController(request: FastifyRequest, reply: FastifyReply) {
  try {
    const payload = await verifyToken(request);
    const userId = extractUserIdFromToken(payload);

    const logoutAllService = new LogoutAllService();
    await logoutAllService.execute(userId);

    clearAuthCookies(reply);

    return reply.status(200).send({
      message: 'Logout global realizado com sucesso.',
    });
  } catch {
    return reply.status(401).send({
      message: 'Token inválido ou expirado',
    });
  }
}
