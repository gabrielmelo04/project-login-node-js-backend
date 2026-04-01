import { randomUUID } from 'node:crypto';
import type { FastifyPluginAsync } from 'fastify';
import { db } from '../../../infra/database';
import { file } from '../../../infra/database/schemas/files';
import { uploadUserImage } from '../../../infra/r2/upload-user-image';

export const userImageRoutes: FastifyPluginAsync = async (app) => {
  // Certifique-se de registrar o plugin @fastify/multipart no app principal!
  app.post<{ Params: { id: string } }>('/users/:id/image', {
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
      consumes: ['multipart/form-data'],
    },
    handler: async (req, reply) => {
      // @ts-expect-error - Fastify multipart adiciona file() dinamicamente
      const data = await req.file();
      if (!data) return reply.status(400).send({ message: 'Arquivo não enviado' });
      const buffer = await data.toBuffer();
      const userId = req.params.id;
      const url = await uploadUserImage(buffer, data.mimetype, userId);
      await db.insert(file).values({
        id: randomUUID(),
        user_id: userId,
        url,
        key_file: data.filename,
        provider: 'r2',
        mime_type: data.mimetype,
        size_file: buffer.length,
        is_public: true,
        created_at: new Date(),
      });
      return reply.send({ url });
    },
  });
};
