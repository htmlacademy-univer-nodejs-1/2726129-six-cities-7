export type TokenPayload = {
  id: string;
  email: string;
  name: string;
  tokenId: string;
  expiresAt: number;
};

declare module 'express-serve-static-core' {
  interface Request {
    tokenPayload?: TokenPayload;
  }
}
