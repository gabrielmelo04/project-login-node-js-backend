import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { changeMyPasswordController } from '../../../app/controllers/change-my-password-controller';
import { createUserController } from '../../../app/controllers/create-user-controller';
import { deleteMyAccountController } from '../../../app/controllers/delete-my-account-controller';
import { getMyProfileController } from '../../../app/controllers/get-my-profile-controller';

const passwordRegex = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/;

const createLocalUserBodySchema = z.object({
  provider: z.literal('local'),
  name: z.string().trim().min(2),
  email: z.email(),
  password: z
    .string()
    .min(6, 'Senha deve ter no mínimo 6 caracteres')
    .regex(
      passwordRegex,
      'Senha deve ter pelo menos uma letra maiúscula, uma minúscula, um número e um caractere especial',
    ),
});

const createGoogleUserBodySchema = z.object({
  provider: z.literal('google'),
  name: z.string().trim().min(2),
  email: z.email(),
  providerAccountId: z.string().trim().min(1),
});

const updateMyPasswordBodySchema = z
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

const deleteMyAccountBodySchema = z.object({
  currentPassword: z.string().min(6).optional(),
});

export const usersRoutes: FastifyPluginAsync = async (app) => {
  app.post(
    '/users',
    {
      schema: {
        tags: ['Users'],
        summary: 'Criar usuário (local ou Google)',
        description:
          'Cria um usuário com provider local ou google. Se o email já existir e o provider for diferente, vincula o provider ao mesmo usuário.',
        body: z.discriminatedUnion('provider', [
          createLocalUserBodySchema,
          createGoogleUserBodySchema,
        ]),
        response: {
          201: z.object({
            userId: z.string(),
            message: z.string(),
          }),
          400: z.object({
            message: z.string(),
          }),
          409: z.object({
            message: z.string(),
          }),
        },
      },
    },
    createUserController,
  );

  app.get(
    '/users/me',
    {
      preHandler: [
        async (req, reply) => {
          try {
            await req.jwtVerify();
          } catch {
            return reply.status(401).send({ message: 'Token inválido ou expirado' });
          }
        },
      ],
      schema: {
        tags: ['Users'],
        summary: 'Buscar perfil do usuário autenticado',
        description: 'Retorna apenas os dados do usuário da sessão atual.',
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        response: {
          200: z.object({
            id: z.string(),
            name: z.string(),
            email: z.string().email(),
            avatar: z.string().optional(),
            providers: z.array(z.enum(['local', 'google'])),
            createdAt: z.date(),
          }),
          401: z.object({
            message: z.string(),
          }),
          404: z.object({
            message: z.string(),
          }),
        },
      },
    },
    getMyProfileController,
  );

  app.patch(
    '/users/me/password',
    {
      preHandler: [
        async (req, reply) => {
          try {
            await req.jwtVerify();
          } catch {
            return reply.status(401).send({ message: 'Token inválido ou expirado' });
          }
        },
      ],
      schema: {
        tags: ['Users'],
        summary: 'Alterar senha da conta local',
        description: 'Permite alterar a senha apenas para usuários com provider local.',
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        body: updateMyPasswordBodySchema,
        response: {
          200: z.object({
            message: z.string(),
          }),
          400: z.object({
            message: z.string(),
          }),
          401: z.object({
            message: z.string(),
          }),
          403: z.object({
            message: z.string(),
          }),
        },
      },
    },
    changeMyPasswordController,
  );

  app.delete(
    '/users/me',
    {
      preHandler: [
        async (req, reply) => {
          try {
            await req.jwtVerify();
          } catch {
            return reply.status(401).send({ message: 'Token inválido ou expirado' });
          }
        },
      ],
      schema: {
        tags: ['Users'],
        summary: 'Excluir a própria conta',
        description:
          'Exclui permanentemente a conta autenticada. Para conta local, exige senha atual no body.',
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        body: deleteMyAccountBodySchema,
        response: {
          200: z.object({
            message: z.string(),
          }),
          400: z.object({
            message: z.string(),
          }),
          401: z.object({
            message: z.string(),
          }),
          404: z.object({
            message: z.string(),
          }),
        },
      },
    },
    deleteMyAccountController,
  );
};
