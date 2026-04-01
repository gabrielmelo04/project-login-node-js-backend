import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { isLeft } from '../../shared/either';
import { CurrentPasswordInvalidError } from '../errors/current-password-invalid-error';
import { CurrentPasswordRequiredError } from '../errors/current-password-required-error';
import { DeleteMyAccountService } from '../services/delete-my-account-service';
import { extractUserIdFromToken, verifyToken } from '../../shared/utils/verify-token';

const deleteMyAccountSchema = z.object({
  currentPassword: z.string().min(6, 'Senha atual deve ter no mínimo 6 caracteres').optional(),
});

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

export async function deleteMyAccountController(request: FastifyRequest, reply: FastifyReply) {
  try {
    const payload = await verifyToken(request);
    const userId = extractUserIdFromToken(payload);

    const { currentPassword } = deleteMyAccountSchema.parse(request.body ?? {});

    const deleteMyAccountService = new DeleteMyAccountService();
    const result = await deleteMyAccountService.execute({
      userId,
      currentPassword,
    });

    if (isLeft(result)) {
      if (result.left instanceof CurrentPasswordRequiredError) {
        return reply.status(400).send({ message: result.left.message });
      }

      if (result.left instanceof CurrentPasswordInvalidError) {
        return reply.status(401).send({ message: result.left.message });
      }

      return reply.status(404).send({ message: result.left.message });
    }

    clearAuthCookies(reply);

    return reply.status(200).send(result.right);
  } catch {
    return reply.status(401).send({ message: 'Token inválido ou expirado' });
  }
}
