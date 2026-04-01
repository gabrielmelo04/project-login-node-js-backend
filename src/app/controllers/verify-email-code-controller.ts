import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { isLeft } from '../../shared/either';
import { InvalidOrExpiredCodeError } from '../errors/invalid-or-expired-code-error';
import { LocalAccountRequiredError } from '../errors/local-account-required-error';
import { VerifyEmailCodeService } from '../services/verify-email-code-service';

const verifyEmailCodeSchema = z.object({
  email: z.email(),
  code: z.string().regex(/^\d{5}$/, 'Código deve possuir 5 dígitos numéricos'),
});

export async function verifyEmailCodeController(request: FastifyRequest, reply: FastifyReply) {
  const { email, code } = verifyEmailCodeSchema.parse(request.body);

  const verifyEmailCodeService = new VerifyEmailCodeService();
  const result = await verifyEmailCodeService.execute({ email, code });

  if (isLeft(result)) {
    if (result.left instanceof LocalAccountRequiredError) {
      return reply.status(404).send({ message: 'Conta local não encontrada para este e-mail.' });
    }

    if (result.left instanceof InvalidOrExpiredCodeError) {
      return reply.status(400).send({ message: result.left.message });
    }

    return reply.status(400).send({ message: 'Não foi possível validar o código.' });
  }

  return reply.status(200).send({ message: 'E-mail verificado com sucesso.' });
}
