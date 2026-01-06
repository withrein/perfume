import 'next-auth';
import { DefaultSession } from 'next-auth';

declare module 'next-auth' {
  interface Session {
    user: {
      id: number;
      email: string;
      firstName?: string;
      lastName?: string;
      role: string;
    } & DefaultSession['user'];
    accessToken: string;
  }

  interface User {
    id: number;
    email: string;
    firstName?: string;
    lastName?: string;
    role: string;
    accessToken: string;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: number;
    role: string;
    accessToken: string;
  }
}
