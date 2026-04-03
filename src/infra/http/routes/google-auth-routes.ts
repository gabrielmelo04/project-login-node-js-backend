import axios from 'axios';
import type { FastifyPluginAsync } from 'fastify';
import * as UAParser from 'ua-parser-js';
import { SessionRepository } from '../../../app/repositories/session-repository';
import { makeCreateUser } from '../../../app/services/factories/make-create-user';
import { env } from '../../../env';
import { db } from '../../../infra/database';

export const googleAuthRoutes: FastifyPluginAsync = async (app) => {
  // Início do fluxo OAuth2: redireciona para a tela de login do Google SEMPRE forçando o seletor de conta
  app.get('/auth/google', async (req, reply) => {
    const params = new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      redirect_uri: env.GOOGLE_REDIRECT_URI,
      response_type: 'code',
      scope: 'profile email',
      prompt: 'consent select_account', // Sempre mostra consentimento E seletor
      // access_type: 'offline', // descomente se quiser refresh token
      // include_granted_scopes: 'true'
    });
    if ((req.query as any)?.flow) params.append('state', (req.query as any).flow as string);
    const googleAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
    return reply.redirect(googleAuthUrl);
  });

  app.get('/auth/google/callback', async (req, reply) => {
    const code = (req.query as any)?.code;
    const flow = (req.query as any)?.flow;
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

      // Se falha no cadastro/login Google, erro
      if (result.left) {
        return reply.status(flow === 'register' ? 409 : 409).send({ message: result.left.message });
      }

      // CAPTURA CONTEXTO: IP e User-Agent
      const ipAddress =
        (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip || undefined;
      const userAgentRaw = req.headers['user-agent'] || '';
      const uaParser = new UAParser.UAParser(userAgentRaw);
      const userAgent = JSON.stringify(uaParser.getResult());

      // Gera Hashs
      const now = Date.now();

      // Usa valores dinâmicos do .env
      // Converte '30s'/'2m' etc para segundos para maxAge dos cookies
      function parseTimeToSeconds(str: string): number {
        if (str.endsWith('ms')) return Math.floor(parseInt(str) / 1000);
        if (str.endsWith('s')) return parseInt(str);
        if (str.endsWith('m')) return parseInt(str) * 60;
        if (str.endsWith('h')) return parseInt(str) * 60 * 60;
        if (str.endsWith('d')) return parseInt(str) * 60 * 60 * 24;
        return parseInt(str) || 0;
      }
      const accessTokenExpireInSec = parseTimeToSeconds(env.JWT_EXPIRES_IN);
      const refreshTokenExpireInSec = parseTimeToSeconds(env.REFRESH_TOKEN_EXPIRES_IN);
      const accessTokenExpireAt = new Date(now + accessTokenExpireInSec * 1000);
      // Aleatório (FAKE). Substitua por lógica forte em prod!
      const accessTokenHash = Buffer.from(Math.random().toString())
        .toString('base64')
        .substring(0, 100);

      // Cria sessão
      const sessionRepository = new SessionRepository(db);
      const createdSession = await sessionRepository.createSession({
        userId: result.right.userId,
        tokenHash: accessTokenHash,
        expireAt: accessTokenExpireAt,
        ipAddress,
        userAgent,
      });

      // Cria access token (vincula sessão, curta duração)
      const accessToken = app.jwt.sign(
        { sub: result.right.userId },
        { expiresIn: env.JWT_EXPIRES_IN },
      );

      // Cria refresh token (ref sessionId), curta duração
      const refreshTokenPayload = {
        sub: result.right.userId,
        tokenId: createdSession.id,
        iat: Math.floor(now / 1000),
      };
      const refreshToken = app.jwt.sign(refreshTokenPayload, {
        expiresIn: env.REFRESH_TOKEN_EXPIRES_IN,
      });
      const refreshTokenHash = Buffer.from(refreshToken).toString('base64').substring(0, 100);
      const refreshTokenExpireAt = new Date(now + refreshTokenExpireInSec * 1000);
      await sessionRepository.updateRefreshTokenHash(
        createdSession.id,
        refreshTokenHash,
        refreshTokenExpireAt,
      );

      // Cookies - SEM auth_token antigo!
      reply.setCookie('auth_token', accessToken, {
        httpOnly: true,
        secure: false,
        sameSite: 'strict',
        path: '/',
        maxAge: accessTokenExpireInSec,
      });
      reply.setCookie('refresh_token', refreshToken, {
        httpOnly: true,
        secure: false,
        sameSite: 'strict',
        path: '/',
        maxAge: refreshTokenExpireInSec,
      });

      // REDIRECT as before
      return reply.redirect(env.URL_FRONTEND + '/auth/callback?provider=google&success=1');
    } catch (err: any) {
      return reply.status(500).send({
        message: 'Erro ao autenticar com Google',
        details: err?.response?.data || err.message,
      });
    }
  });
};
