import type { FastifyRequest } from 'fastify';
import type { JwtPayload } from '../../app/@types/jwt-payload-type';
import { InvalidTokenError } from '../../app/errors/invalid-token-error';

export async function verifyToken(request: FastifyRequest): Promise<JwtPayload> {
  try {
    await request.jwtVerify();
    return request.user as JwtPayload;
  } catch (_error) {
    throw new InvalidTokenError('Token inválido ou expirado');
  }
}

export function extractUserIdFromToken(payload: JwtPayload): string {
  return payload.sub;
}
