import type { FastifyReply, FastifyRequest } from 'fastify';
import type { CreateUserInput } from '../@types/user-type';
import { AccountProviderAlreadyLinkedError } from '../errors/account-provider-already-linked-error';
import { EmailAlreadyExistsError } from '../errors/email-already-exists-error';
import { makeCreateUser } from '../services/factories/make-create-user';
import { SendVerificationEmailCodeService } from '../services/send-verification-email-code-service';

export async function createUserController(
  request: FastifyRequest<{ Body: CreateUserInput }>,
  reply: FastifyReply,
) {
  const createUserService = makeCreateUser();

  // Corrigindo tipagem para evitar erro de spread e uso de any
  let body: CreateUserInput & { picture?: string } = request.body;
  if (
    body.provider === 'google' &&
    !body.picture &&
    typeof request.user === 'object' &&
    request.user !== null &&
    'picture' in request.user &&
    typeof (request.user as Record<string, unknown>).picture === 'string'
  ) {
    body = { ...body, picture: (request.user as Record<string, any>).picture };
  }

  const result = await createUserService.execute(body);

  if (result.left) {
    if (
      result.left instanceof EmailAlreadyExistsError ||
      result.left instanceof AccountProviderAlreadyLinkedError
    ) {
      return reply.status(409).send({ message: result.left.message });
    }

    return reply.status(400).send({ message: 'Não foi possível criar o usuário.' });
  }

  if (request.body.provider === 'local') {
    const sendVerificationEmailCodeService = new SendVerificationEmailCodeService();

    await sendVerificationEmailCodeService.execute({
      email: request.body.email,
      name: request.body.name,
      mailer: request.server.nodemailer,
    });
  }

  return reply.status(201).send({
    userId: result.right.userId, //É essencial para o cliente continuar a jornada de login/sessão
    message:
      request.body.provider === 'local'
        ? 'Usuário criado com sucesso! Enviamos um código para verificação do e-mail.'
        : 'Usuário criado com sucesso!',
  });
}
