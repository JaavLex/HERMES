import { PrismaClient } from '@prisma/client';

// Singleton PrismaClient instance with connection pooling
// This prevents "too many connections" errors on Heroku
const globalForPrisma = global as unknown as { prisma: PrismaClient };

// Configure connection pool based on environment
// Heroku Essential-0 allows 20 connections max
const connectionLimit = process.env.DATABASE_CONNECTION_LIMIT 
  ? parseInt(process.env.DATABASE_CONNECTION_LIMIT) 
  : 5; // Conservative limit for Heroku

// Build connection URL with pooling parameters
const getDatabaseUrl = () => {
  const baseUrl = process.env.DATABASE_URL;
  if (!baseUrl) return undefined;
  
  // SQLite URLs (file:./dev.db) don't support connection pooling params
  if (baseUrl.startsWith('file:')) {
    return baseUrl;
  }
  
  // Add connection pool parameters to PostgreSQL URL
  try {
    const url = new URL(baseUrl);
    url.searchParams.set('connection_limit', connectionLimit.toString());
    url.searchParams.set('pool_timeout', '20');
    return url.toString();
  } catch {
    // If URL parsing fails, return as-is
    return baseUrl;
  }
};

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
    datasources: {
      db: {
        url: getDatabaseUrl(),
      },
    },
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

// Graceful shutdown
process.on('beforeExit', async () => {
  await prisma.$disconnect();
});
