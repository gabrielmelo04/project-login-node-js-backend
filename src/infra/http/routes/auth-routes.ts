import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { forgotPasswordController } from '../../../app/controllers/forgot-password-controller';
import { loginController } from '../../../app/controllers/login-controller';
import { logoutAllController } from '../../../app/controllers/logout-all-controller';
import { logoutController } from '../../../app/controllers/logout-controller';
import { refreshTokenController } from '../../../app/controllers/refresh-token-controller';
import { resetPasswordWithCodeController } from '../../../app/controllers/reset-password-with-code-controller';
import { verifyEmailCodeController } from '../../../app/controllers/verify-email-code-controller';

const passwordRegex = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/;

const loginBodySchema = z.object({
  email: z.email(),
  password: z
    .string()
    .min(6, 'Senha deve ter no mínimo 6 caracteres')
    .regex(
      passwordRegex,
      'Senha deve ter pelo menos uma letra maiúscula, uma minúscula, um número e um caractere especial',
    ),
});

const refreshTokenBodySchema = z.object({
  userId: z.string().uuid('User ID inválido'),
  sessionId: z.string().uuid('Session ID inválido'),
});

const verifyEmailCodeBodySchema = z.object({
  email: z.email(),
  code: z.string().regex(/^\d{5}$/, 'Código deve possuir 5 dígitos numéricos'),
});

const forgotPasswordBodySchema = z.object({
  email: z.email(),
});

const resetPasswordWithCodeBodySchema = z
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

export const authRoutes: FastifyPluginAsync = async (app) => {
  app.post(
    '/auth/login',
    {
      schema: {
        tags: ['Auth'],
        summary: 'Login com email e senha',
        description:
          'Autentica usuário local, define cookies httpOnly auth_token e refresh_token, e retorna informações básicas da sessão.',
        body: loginBodySchema,
        response: {
          200: z.object({
            userId: z.string(),
            message: z.string(),
          }),
          401: z.object({
            message: z.string(),
          }),
          500: z.object({
            message: z.string(),
          }),
        },
      },
    },
    loginController,
  );

  app.post(
    '/auth/refresh',
    {
      schema: {
        tags: ['Auth'],
        summary: 'Renovar sessão com refresh token',
        description:
          'Valida refresh_token via cookie e renova access/refresh tokens com rotação segura.',
        body: refreshTokenBodySchema,
        response: {
          200: z.object({
            message: z.string(),
          }),
          401: z.object({
            message: z.string(),
          }),
          500: z.object({
            message: z.string(),
          }),
        },
      },
    },
    refreshTokenController,
  );

  app.post(
    '/auth/verify-email',
    {
      schema: {
        tags: ['Auth'],
        summary: 'Validar código de ativação da conta',
        description:
          'Valida o código enviado por e-mail no cadastro local e ativa a conta, marcando o código como usado.',
        body: verifyEmailCodeBodySchema,
        response: {
          200: z.object({
            message: z.string(),
          }),
          400: z.object({
            message: z.string(),
          }),
          404: z.object({
            message: z.string(),
          }),
        },
      },
    },
    verifyEmailCodeController,
  );

  app.post(
    '/auth/forgot-password',
    {
      schema: {
        tags: ['Auth'],
        summary: 'Solicitar código para redefinir senha',
        description: 'Envia para o e-mail um código de 5 dígitos com validade de 5 minutos.',
        body: forgotPasswordBodySchema,
        response: {
          200: z.object({
            message: z.string(),
          }),
        },
      },
    },
    forgotPasswordController,
  );

  app.post(
    '/auth/reset-password',
    {
      schema: {
        tags: ['Auth'],
        summary: 'Redefinir senha com código',
        description:
          'Valida o código enviado por e-mail e altera a senha da conta local, marcando o código como usado.',
        body: resetPasswordWithCodeBodySchema,
        response: {
          200: z.object({
            message: z.string(),
          }),
          400: z.object({
            message: z.string(),
          }),
          404: z.object({
            message: z.string(),
          }),
        },
      },
    },
    resetPasswordWithCodeController,
  );

  app.post(
    '/auth/logout',
    {
      schema: {
        tags: ['Auth'],
        summary: 'Logout da sessão atual',
        description:
          'Revoga a sessão atual (quando refresh token for válido) e remove cookies auth_token/refresh_token.',
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        response: {
          200: z.object({
            message: z.string(),
          }),
        },
      },
    },
    logoutController,
  );

  app.post(
    '/auth/logout-all',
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
        tags: ['Auth'],
        summary: 'Logout em todos os dispositivos',
        description: 'Revoga todas as sessões ativas do usuário autenticado e limpa os cookies.',
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        response: {
          200: z.object({
            message: z.string(),
          }),
          401: z.object({
            message: z.string(),
          }),
        },
      },
    },
    logoutAllController,
  );
};
