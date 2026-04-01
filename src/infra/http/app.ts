import fastifyCookie from '@fastify/cookie';
import fastifyCors from '@fastify/cors';
import fastifyJwt from '@fastify/jwt';
import fastifySwagger from '@fastify/swagger';
import fastifyApiReference from '@scalar/fastify-api-reference';
import type { FastifyError } from 'fastify';
import fastify from 'fastify';
import {
  hasZodFastifySchemaValidationErrors,
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod';
import { env } from '../../env';
// Plugins e rotas internas
import { fastifyNodemailerPlugin } from './plugins/fastify-nodemailer-plugin';
import { authRoutes } from './routes/auth-routes';
import { googleAuthRoutes } from './routes/google-auth-routes';
import { userImageRoutes } from './routes/user-image-routes';
import { usersRoutes } from './routes/users-routes';

export const app = fastify({
  logger: true,
}).withTypeProvider<ZodTypeProvider>();

app.setValidatorCompiler(validatorCompiler);
app.setSerializerCompiler(serializerCompiler);

app.setErrorHandler((error: FastifyError, req, res) => {
  if (hasZodFastifySchemaValidationErrors(error)) {
    return res.status(400).send({ message: 'Erro de validação', details: error.message });
  }

  // Log de erros para monitoramento (produção e desenvolvimento)
  const statusCode = error.statusCode || 500;

  if (statusCode >= 500) {
    // Erros 5xx são críticos - registrar com contexto para monitoramento.
    req.log.error(
      {
        timestamp: new Date().toISOString(),
        method: req.method,
        url: req.url,
        statusCode,
        message: error.message,
        ...(env.NODE_ENV === 'dev' && { stack: error.stack }),
      },
      'Unhandled server error',
    );
  }

  return res.status(statusCode).send({
    message: statusCode >= 500 ? 'Internal server error' : error.message || 'Request error',
  });
});

app.register(fastifyJwt, {
  secret: env.JWT_SECRET,
  cookie: {
    cookieName: 'auth_token',
    signed: false,
  },
  sign: {
    expiresIn: env.JWT_EXPIRES_IN,
  },
});

// Debug: Verificar se o método jwt está disponível após o registro do plugin
if (env.NODE_ENV === 'dev') {
  console.log('app.jwt após registro do plugin:', typeof app.jwt);
}

app.register(fastifyCors, {
  origin: '*', // Ajuste conforme produção!
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
});

app.register(fastifyCookie, {
  secret: env.CRYPTO_KEY, // for cookies signature
  hook: 'onRequest',
});

app.register(fastifySwagger, {
  openapi: {
    info: {
      title: 'Logins Backend API',
      description: 'API de autenticação com cadastro local/google, JWT e refresh token',
      version: '1.0.0',
    },
    servers: [
      {
        url: `http://localhost:${env.PORT}`,
        description: 'Ambiente local',
      },
    ],
    tags: [
      { name: 'Users', description: 'Cadastro e vínculo de provedores de usuário' },
      { name: 'Auth', description: 'Login e renovação de sessão' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
        cookieAuth: {
          type: 'apiKey',
          in: 'cookie',
          name: 'auth_token',
        },
      },
    },
  },
  transform: jsonSchemaTransform,
});

app.register(fastifyApiReference, {
  routePrefix: '/reference',
  configuration: {
    title: 'Logins Backend API Reference',
    theme: 'kepler',
  },
});

app.register(fastifyNodemailerPlugin);
app.register(usersRoutes);
app.register(authRoutes);
app.register(userImageRoutes);
app.register(googleAuthRoutes);

//Arrumar a url que está sendo armazenado no banco e no r2 estão diferentes:
// https://pub-2a596ba6c6d9437eabd50da747824dc7.r2.dev/imagens/019d495d-6013-7e8e-b996-1b219fc9f488/52745dcc-cff9-4500-acce-2e0cc4a2234d

//O que vem pelo R2:
// https://pub-2a596ba6c6d9437eabd50da747824dc7.r2.dev/login-backend-node/imagens/019d495d-6013-7e8e-b996-1b219fc9f488/52745dcc-cff9-4500-acce-2e0cc4a2234d
