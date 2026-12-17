import "next-auth";

declare module "next-auth" {
  interface Session {
    identity?: { id: string; version: number };
  }

  interface User {
    sessionVersion: number;
  }
}
