export type CreateAccountInput =
  | {
      userId: string;
      provider: 'local';
      providerAccountId: string; // email no login local
      passwordHash: string;
    }
  | {
      userId: string;
      provider: 'google';
      providerAccountId: string; // google_id
      passwordHash?: never;
    };
