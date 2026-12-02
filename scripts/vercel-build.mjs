// Vercel build: map Supabase's integration variables to ours, apply database changes, build.
import { execSync } from "node:child_process";

const env = { ...process.env };
env.DATABASE_URL ||= env.POSTGRES_PRISMA_URL;
if (!env.DIRECT_URL && env.DATABASE_URL) {
  // Migrations need a session connection. Supabase's pooler serves one on port 5432 of the
  // same host as the pooled (6543) URL, and it works over IPv4 (which Vercel needs).
  const u = new URL(env.DATABASE_URL);
  if (u.port === "6543") u.port = "5432";
  u.searchParams.delete("pgbouncer");
  u.searchParams.delete("connection_limit");
  env.DIRECT_URL = u.toString();
}
const run = (cmd) => execSync(cmd, { stdio: "inherit", env });
run("npx prisma generate");
if (env.DATABASE_URL) run("npx prisma migrate deploy");
else console.warn("No database URL set: skipping migrations.");
run("npx next build");
