import * as dotenv from 'dotenv';
import { resolve } from 'path';
import { DataSource } from 'typeorm';

dotenv.config({ path: resolve(__dirname, '../../.env') });

const host =
  process.env.DB_HOST === 'postgres' && process.env.RUNNING_IN_DOCKER !== 'true'
    ? 'localhost'
    : process.env.DB_HOST || 'localhost';
const useSsl =
  process.env.DB_SSL === 'true' || host.includes('supabase.co');

export default new DataSource({
  type: 'postgres',
  host ,
  port: Number(process.env.DB_PORT) || 5432,
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'rootpassword',
  database: process.env.DB_NAME || 'organizador_financeiro',
  ssl: useSsl ? { rejectUnauthorized: false } : false,
  synchronize: false,
  entities: ['src/**/*.entity{.ts,.js}'],
  migrations: ['src/database/migrations/*{.ts,.js}'],
});