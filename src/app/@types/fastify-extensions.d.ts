import type { FastifyReply, FastifyRequest } from 'fastify';
import type { Transporter } from 'nodemailer';

declare module 'fastify' {
  interface FastifyInstance {
    nodemailer: Transporter;
    // Outras extensões customizadas podem ser adicionadas aqui
  }
}
