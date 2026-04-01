import type { FastifyReply, FastifyRequest } from 'fastify';
import { isLeft } from '../../shared/either';
import { GetMyProfileService } from '../services/get-my-profile-service';
import { extractUserIdFromToken, verifyToken } from '../../shared/utils/verify-token';

export async function getMyProfileController(request: FastifyRequest, reply: FastifyReply) {
  try {
    const payload = await verifyToken(request);
    const userId = extractUserIdFromToken(payload);

    const getMyProfileService = new GetMyProfileService();
    const result = await getMyProfileService.execute(userId);

    if (isLeft(result)) {
      return reply.status(404).send({ message: result.left.message });
    }

    return reply.status(200).send(result.right);
  } catch {
    return reply.status(401).send({ message: 'Token inválido ou expirado' });
  }
}
