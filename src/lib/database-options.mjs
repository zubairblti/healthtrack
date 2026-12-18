/** @param {string | URL | undefined} value */
export function databaseOptions(value) {
  if (!value) throw new Error("DATABASE_URL is required");
  const url = new URL(value);
  if (url.protocol !== "mysql:" || !url.hostname || !url.username || !url.password || url.pathname.length < 2) {
    throw new Error("DATABASE_URL must specify a MariaDB database and authenticated account");
  }
  return {
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.slice(1)),
  };
}
