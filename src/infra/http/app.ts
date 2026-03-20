import fastifyCors from '@fastify/cors';
import type { FastifyError } from 'fastify';
import fastify from 'fastify';
import {
  hasZodFastifySchemaValidationErrors,
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod';
import { env } from '../../env';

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

app.register(fastifyCors, {
  origin: '*',
});
