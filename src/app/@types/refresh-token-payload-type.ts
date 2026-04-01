export type RefreshTokenPayload = {
  sub: string; // userId
  tokenId: string; // sessionId
  iat: number; // issuedAt
};
