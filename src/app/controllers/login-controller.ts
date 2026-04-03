import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { isLeft } from '../../shared/either';
import { InvalidCredentialsError } from '../errors/invalid-credencials-error';
import { makeLogin } from '../services/factories/make-login';

const passwordRegex = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/;

const loginSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z
    .string()
    .min(6, 'Senha deve ter no mínimo 6 caracteres')
    .regex(
      passwordRegex,
      'Senha deve ter pelo menos uma letra maiúscula, uma minúscula, um número e um caractere especial',
    ),
});

type LoginInput = z.infer<typeof loginSchema>;

function getJwtSign(
  request: FastifyRequest,
): (payload: Record<string, unknown>, options?: { expiresIn?: string }) => string {
  // biome-ignore lint/suspicious/noExplicitAny: JWT module is not typed
  const jwtModule: any = (request as any).jwt;
  return jwtModule.sign.bind(jwtModule);
}

export async function loginController(
  request: FastifyRequest<{
    Body: LoginInput;
  }>,
  reply: FastifyReply,
) {
  try {
    const { email, password } = request.body;

    // Extrair IP e User-Agent
    const ipAddress =
      (request.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      request.ip ||
      undefined;
    const userAgent = request.headers['user-agent'];

    const loginService = makeLogin();
    const result = await loginService.execute(
      {
        email,
        password,
        ipAddress,
        userAgent,
      },
      getJwtSign(request),
    );

    if (isLeft(result)) {
      const error = result.left;
      if (error instanceof InvalidCredentialsError) {
        return reply.status(401).send({
          message: error.message || 'Credenciais inválidas',
        });
      }
    }

    if (!result.right) {
      return reply.status(500).send({
        message: 'Erro ao fazer login',
      });
    }

    const { userId, token, refreshToken } = result.right;

    // Armazenar access token no cookie (mais seguro que response body)
    reply.setCookie('auth_token', token, {
      httpOnly: true,
      secure: false,
      sameSite: 'strict',
      path: '/',
      maxAge: 15 * 60, // 15 minutos em segundos
    });

    console.log('Login -> Refresh Token:', refreshToken); // Log para debug, remova em produção

    // Armazenar refresh token no cookie (válido por 7 dias)
    reply.setCookie('refresh_token', refreshToken, {
      httpOnly: true,
      secure: false,
      sameSite: 'strict',
      path: '/',
      maxAge: 7 * 24 * 60 * 60, // 7 dias em segundos
    });

    return reply.status(200).send({
      userId,
      message: 'Login realizado com sucesso',
    });
  } catch (error) {
    console.error('Login controller error:', error);
    return reply.status(500).send({
      message: 'Erro ao fazer login',
    });
  }
}
