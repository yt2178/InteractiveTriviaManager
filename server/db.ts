import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from "@shared/schema";
import dotenv from 'dotenv';

dotenv.config();

// Build connection string from individual environment variables (Replit PostgreSQL)
// Fallback to DATABASE_URL if individual vars are not available
const connectionString = process.env.PGHOST && process.env.PGUSER && process.env.PGPASSWORD && process.env.PGDATABASE
  ? `postgresql://${process.env.PGUSER}:${process.env.PGPASSWORD}@${process.env.PGHOST}:${process.env.PGPORT || 5432}/${process.env.PGDATABASE}?sslmode=require`
  : process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "Database connection must be configured. Set PGHOST/PGUSER/PGPASSWORD/PGDATABASE or DATABASE_URL",
  );
}

export const pool = new Pool({ connectionString });
export const db = drizzle({ client: pool, schema });
