import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { isLeft } from '../../shared/either';
import { CurrentPasswordInvalidError } from '../errors/current-password-invalid-error';
import { LocalAccountRequiredError } from '../errors/local-account-required-error';
import { SamePasswordNotAllowedError } from '../errors/same-password-not-allowed-error';
import { ChangeMyPasswordService } from '../services/change-my-password-service';
import { extractUserIdFromToken, verifyToken } from '../../shared/utils/verify-token';

const passwordRegex = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/;

const changeMyPasswordSchema = z
  .object({
    currentPassword: z.string().min(6, 'Senha atual deve ter no mínimo 6 caracteres'),
    newPassword: z
      .string()
      .min(6, 'Nova senha deve ter no mínimo 6 caracteres')
      .regex(
        passwordRegex,
        'Nova senha deve ter pelo menos uma letra maiúscula, uma minúscula, um número e um caractere especial',
      ),
    confirmNewPassword: z
      .string()
      .min(6, 'Confirmação da nova senha deve ter no mínimo 6 caracteres'),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    path: ['confirmNewPassword'],
    message: 'A confirmação da nova senha precisa ser igual à nova senha.',
  });

export async function changeMyPasswordController(request: FastifyRequest, reply: FastifyReply) {
  try {
    const payload = await verifyToken(request);
    const userId = extractUserIdFromToken(payload);

    const { currentPassword, newPassword } = changeMyPasswordSchema.parse(request.body);

    const changeMyPasswordService = new ChangeMyPasswordService();
    const result = await changeMyPasswordService.execute({
      userId,
      currentPassword,
      newPassword,
    });

    if (isLeft(result)) {
      if (result.left instanceof CurrentPasswordInvalidError) {
        return reply.status(401).send({ message: result.left.message });
      }

      if (result.left instanceof LocalAccountRequiredError) {
        return reply.status(403).send({ message: result.left.message });
      }

      if (result.left instanceof SamePasswordNotAllowedError) {
        return reply.status(400).send({ message: result.left.message });
      }

      return reply.status(400).send({ message: 'Não foi possível alterar a senha.' });
    }

    return reply.status(200).send(result.right);
  } catch {
    return reply.status(401).send({ message: 'Token inválido ou expirado' });
  }
}
