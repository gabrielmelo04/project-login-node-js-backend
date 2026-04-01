import type { FastifyPluginAsync } from 'fastify';
import fastifyNodemailer from 'fastify-nodemailer';
import { env } from '../../../env';

export const fastifyNodemailerPlugin: FastifyPluginAsync = async (app) => {
  app.register(fastifyNodemailer, {
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth: env.SMTP_USER && env.SMTP_PASS ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  });
};
