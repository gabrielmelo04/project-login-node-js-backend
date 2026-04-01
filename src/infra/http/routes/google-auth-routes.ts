import axios from 'axios';
import type { FastifyPluginAsync } from 'fastify';
import { makeCreateUser } from '../../../app/services/factories/make-create-user';
import { env } from '../../../env';

export const googleAuthRoutes: FastifyPluginAsync = async (app) => {
  app.get('/auth/google/callback', async (req, reply) => {
    const { code } = req.query as { code: string };
    if (!code) return reply.status(400).send({ message: 'Código não informado' });

    try {
      // Troca o código pelo access_token
      const tokenRes = await axios.post(
        'https://oauth2.googleapis.com/token',
        new URLSearchParams({
          code,
          client_id: env.GOOGLE_CLIENT_ID,
          client_secret: env.GOOGLE_CLIENT_SECRET,
          redirect_uri: env.GOOGLE_REDIRECT_URI,
          grant_type: 'authorization_code',
        }),
        { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } },
      );
      const { access_token } = tokenRes.data;

      // Busca dados do usuário
      const userRes = await axios.get('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${access_token}` },
      });
      const { email, name, id: providerAccountId, picture } = userRes.data;

      // Cria/atualiza usuário
      const createUserService = makeCreateUser();
      const result = await createUserService.execute({
        provider: 'google',
        name,
        email,
        providerAccountId,
        picture,
      });

      if (result.left) {
        console.log('Erro ao criar/atualizar usuário:', result.left);
        if (
          result.left.message ===
          'A conta com provider "google" já está vinculada para este usuário.'
        ) {
          return reply.redirect(env.URL_FRONTEND + '/register-conflict');
        }

        return reply.status(409).send({ message: result.left.message });
      }

      // Gera o JWT e armazena no cookie - Erro vem daqui
      const token = app.jwt.sign({ sub: result.right.userId });
      reply.setCookie('auth_token', token, {
        path: '/',
        httpOnly: true,
        sameSite: 'strict',
        secure: env.NODE_ENV === 'production',
        maxAge: 60 * 60 * 24 * 7, // 7 dias (segundos)
      });
      // Redireciona para o frontend sem token na URL
      return reply.redirect(env.URL_FRONTEND + '/dashboard');
    } catch (err: any) {
      console.log(err.response?.data || err.message);
      return reply.status(500).send({
        message: 'Erro ao autenticar com Google',
        details: err?.response?.data || err.message,
      });
    }
  });
};
