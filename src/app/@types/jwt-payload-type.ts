export type JwtPayload = {
  sub: string; // userId
  name: string;
  email: string;
  avatar?: string; // url da imagem (opcional)
};
