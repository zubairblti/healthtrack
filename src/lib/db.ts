import "server-only";

import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { databaseOptions } from "./database-options.mjs";
import { PrismaClient } from "@/generated/prisma/client";

const globalDatabase = globalThis as typeof globalThis & {
  healthTrackPrisma?: PrismaClient;
  healthTrackPrismaConstructor?: typeof PrismaClient;
};

let productionClient: PrismaClient | undefined;

function createClient() {
  return new PrismaClient({
    adapter: new PrismaMariaDb({
      ...databaseOptions(process.env.DATABASE_URL),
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
