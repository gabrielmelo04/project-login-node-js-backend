import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { RequestPasswordResetService } from '../services/request-password-reset-service';

const forgotPasswordSchema = z.object({
  email: z.email(),
});

export async function forgotPasswordController(request: FastifyRequest, reply: FastifyReply) {
  const { email } = forgotPasswordSchema.parse(request.body);

  const requestPasswordResetService = new RequestPasswordResetService();

  await requestPasswordResetService.execute({
    email,
    mailer: request.server.nodemailer,
  });

  return reply
    .status(200)
    .send({ message: 'Se o e-mail existir, um código de recuperação foi enviado.' });
}
