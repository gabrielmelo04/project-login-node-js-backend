import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { isLeft } from '../../shared/either';
import { InvalidOrExpiredCodeError } from '../errors/invalid-or-expired-code-error';
import { LocalAccountRequiredError } from '../errors/local-account-required-error';
import { ResetPasswordWithCodeService } from '../services/reset-password-with-code-service';

const passwordRegex = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/;

const resetPasswordWithCodeSchema = z
  .object({
    email: z.email(),
    code: z.string().regex(/^\d{5}$/, 'Código deve possuir 5 dígitos numéricos'),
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

export async function resetPasswordWithCodeController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { email, code, newPassword } = resetPasswordWithCodeSchema.parse(request.body);

  const resetPasswordWithCodeService = new ResetPasswordWithCodeService();
  const result = await resetPasswordWithCodeService.execute({ email, code, newPassword });

  if (isLeft(result)) {
    if (result.left instanceof LocalAccountRequiredError) {
      return reply.status(404).send({ message: 'Conta local não encontrada para este e-mail.' });
    }

    if (result.left instanceof InvalidOrExpiredCodeError) {
      return reply.status(400).send({ message: result.left.message });
    }

    return reply.status(400).send({ message: 'Não foi possível redefinir a senha.' });
  }

  return reply.status(200).send({ message: 'Senha redefinida com sucesso.' });
}
