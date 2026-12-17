import "server-only";

import { compare } from "bcryptjs";
import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { database } from "@/lib/db";
import { signInInput } from "./credentials";
import { allowAuthenticationAttempt, authenticationSecret } from "./rate-limit";

const dummyHash = "$2b$12$4aSWd/jKNsa8/Z2NHUE21.r8KyKlzM2NvFO1WJvXXnJKM6kf3hUae";

export function authOptions(): NextAuthOptions {
  return {
    secret: authenticationSecret(),
    pages: { signIn: "/login" },
    session: { strategy: "jwt", maxAge: 60 * 60 * 8 },
    providers: [
      CredentialsProvider({
        name: "Email and password",
        credentials: {
          email: { label: "Email", type: "email" },
          password: { label: "Password", type: "password" },
        },
        async authorize(credentials) {
          const input = signInInput.safeParse(credentials);
          if (!input.success) return null;

          const { email, password } = input.data;
          if (!(await allowAuthenticationAttempt("login", email, 10))) return null;

          const user = await database().user.findUnique({
            where: { email },
            select: { id: true, email: true, name: true, passwordHash: true, sessionVersion: true },
          });
          const valid = await compare(password, user?.passwordHash ?? dummyHash);
          if (!user?.passwordHash || !valid) return null;

          return { id: user.id, name: user.name, email: user.email, sessionVersion: user.sessionVersion };
        },
      }),
    ],
    callbacks: {
      jwt({ token, user }) {
        if (user) token.sessionVersion = user.sessionVersion;
        return token;
      },
      session({ session, token }) {
        if (token.sub && typeof token.sessionVersion === "number") {
          session.identity = { id: token.sub, version: token.sessionVersion };
        }
        return session;
      },
    },
  };
}
