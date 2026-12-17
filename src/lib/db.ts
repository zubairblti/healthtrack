import "server-only";

import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@/generated/prisma/client";

const globalDatabase = globalThis as typeof globalThis & {
  healthTrackPrisma?: PrismaClient;
  healthTrackPrismaConstructor?: typeof PrismaClient;
};

let productionClient: PrismaClient | undefined;

function createClient() {
  const value = process.env.DATABASE_URL;
  if (!value) throw new Error("DATABASE_URL is required");

  const url = new URL(value);
  if (url.protocol !== "mysql:" || !url.username || !url.password || url.pathname.length < 2) {
    throw new Error("DATABASE_URL must specify a MariaDB database and authenticated account");
  }

  return new PrismaClient({
    adapter: new PrismaMariaDb({
      host: url.hostname,
      port: Number(url.port || 3306),
      user: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      database: decodeURIComponent(url.pathname.slice(1)),
      connectionLimit: 5,
      connectTimeout: 5000,
    }),
  });
}

export function database() {
  if (process.env.NODE_ENV === "production") {
    return (productionClient ??= createClient());
  }

  if (globalDatabase.healthTrackPrismaConstructor !== PrismaClient) {
    void globalDatabase.healthTrackPrisma?.$disconnect().catch(() => undefined);
    globalDatabase.healthTrackPrisma = createClient();
    globalDatabase.healthTrackPrismaConstructor = PrismaClient;
  }
  return (globalDatabase.healthTrackPrisma ??= createClient());
}
