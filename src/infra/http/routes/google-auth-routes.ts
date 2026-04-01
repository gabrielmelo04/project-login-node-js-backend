import axios from 'axios';
import type { FastifyPluginAsync } from 'fastify';
import { makeCreateUser } from '../../../app/services/factories/make-create-user';
import { env } from '../../../env';

export const googleAuthRoutes: FastifyPluginAsync = async (app) => {
  app.get('/auth/google/callback', async (req, reply) => {
    const { code, flow } = req.query as { code: string; flow?: string };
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

      // Lógica de fluxo/intenções de registro/login
      // flow=register: se o GoogleID já existe, redireciona para register-conflict
      // flow=login ou default: se existe GoogleID, faz login; se não existe, cria e faz login
      if (flow === 'register') {
        if (result.left) {
          // Se já existe Google vinculado, cai aqui
          console.log('Erro ao registrar usuário Google:', result.left);
          // Qualquer conflito do Google redireciona para as telas de conflito
          if (
            result.left.message ===
            'A conta com provider "google" já está vinculada para este usuário.'
          ) {
            return reply.redirect(env.URL_FRONTEND + '/register-conflict');
          }
          // Outros conflitos, erro padrão
          return reply.status(409).send({ message: result.left.message });
        }
        // Registro Google OK, gera token e vai para dashboard (primeira vez, nunca existiu esse GoogleID)
        const token = app.jwt.sign({ sub: result.right.userId });
        reply.setCookie('auth_token', token, {
          path: '/',
          httpOnly: true,
          sameSite: 'strict',
          secure: env.NODE_ENV === 'production',
          maxAge: 60 * 60 * 24 * 7, // 7 dias
        });
        return reply.redirect(env.URL_FRONTEND + '/dashboard');
      } else {
        // LOGIN FLOW (default): se deu certo, ou criou e loga
        if (result.left) {
          // Só retorna erro se não for caso esperado
          console.log('Erro ao fazer login Google:', result.left);
          return reply.status(409).send({ message: result.left.message });
        }
        // Login OK, gera token
        const token = app.jwt.sign({ sub: result.right.userId });
        reply.setCookie('auth_token', token, {
          path: '/',
          httpOnly: true,
          sameSite: 'strict',
          secure: env.NODE_ENV === 'production',
          maxAge: 60 * 60 * 24 * 7, // 7 dias
        });
        return reply.redirect(env.URL_FRONTEND + '/dashboard');
      }
    } catch (err: any) {
      console.log(err.response?.data || err.message);
      return reply.status(500).send({
        message: 'Erro ao autenticar com Google',
        details: err?.response?.data || err.message,
      });
    }
  });
};
