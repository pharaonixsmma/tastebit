import type { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';

const DEMO_EMAIL = process.env.DEMO_OWNER_EMAIL || 'owner@chaiandchill.in';
const DEMO_PASSWORD = process.env.DEMO_OWNER_PASSWORD || 'tapbite123';

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET || 'tapbite-dev-secret-change-in-production-32chars',
  session: {
    strategy: 'jwt',
    maxAge: 7 * 24 * 60 * 60,
  },
  pages: {
    signIn: '/login',
  },
  providers: [
    CredentialsProvider({
      name: 'Café Owner Credentials',
      credentials: {
        email: { label: 'Email', type: 'email', placeholder: 'owner@chaiandchill.in' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const email = credentials?.email?.trim().toLowerCase();
        const password = credentials?.password;
        if (!email || !password) return null;

        if (email === DEMO_EMAIL.toLowerCase() && password === DEMO_PASSWORD) {
          return {
            id: 'owner-1',
            name: 'Arjun Mehta',
            email: DEMO_EMAIL,
            role: 'owner',
          };
        }

        // Allow any valid demo credentials when email matches business domain in MVP mode
        return null;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = 'owner';
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as { role?: string }).role = (token.role as string) || 'owner';
      }
      return session;
    },
  },
};
