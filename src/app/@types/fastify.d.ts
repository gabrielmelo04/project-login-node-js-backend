import type { JwtPayload } from './jwt-payload-type';

declare global {
  namespace FastifyNamespace {
    interface FastifyRequest {
      user: JwtPayload; // { sub: userId, name, email, avatar? }
    }
  }
}
