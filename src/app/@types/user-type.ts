export type CreateUserRepositoryInput = {
  name: string;
  email: string;
};

export type CreateUserInput =
  | {
      provider: 'local';
      name: string;
      email: string;
      password: string;
      picture?: string;
    }
  | {
      provider: 'google';
      name: string;
      email: string;
      providerAccountId: string;
      picture?: string;
    };
