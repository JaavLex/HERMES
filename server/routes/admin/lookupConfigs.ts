import type { Prisma } from '@prisma/client';
import { prisma } from '../../utils/prisma.js';

export type LookupType = 'rank' | 'function' | 'license' | 'vehicle-type' | 'trailer-type';

export const LOOKUP_TYPES: readonly LookupType[] = [
  'rank',
  'function',
  'license',
  'vehicle-type',
  'trailer-type',
] as const;

// Prisma db client — either the singleton or a transaction client.
type Db = typeof prisma | Prisma.TransactionClient;

// Names of Prisma model delegates on the client. Stored as a string so we can
// look them up on a transaction client (`tx[modelName]`) inside `$transaction`.
type LookupModelName = 'rankDef' | 'functionDef' | 'licenseDef' | 'vehicleTypeDef' | 'trailerTypeDef';

export interface LookupConfig {
  modelName: LookupModelName;
  // Prisma's strong typing makes a single union type awkward; the config table
  // is the intentional escape hatch, so a few `as any` casts on the model are OK.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  model: any;
  usage: (key: string, db?: Db) => Promise<number>;
  responseKey: string;
}

export const LOOKUP_CONFIGS: Record<LookupType, LookupConfig> = {
  rank: {
    modelName: 'rankDef',
    model: prisma.rankDef,
    usage: (key, db = prisma) => db.personnel.count({ where: { rank: key } }),
    responseKey: 'rank',
  },
  function: {
    modelName: 'functionDef',
    model: prisma.functionDef,
    usage: (key, db = prisma) => db.personnel.count({ where: { function: key } }),
    responseKey: 'function',
  },
  license: {
    modelName: 'licenseDef',
    model: prisma.licenseDef,
    usage: (key, db = prisma) =>
      db.personnel.count({ where: { licenses: { contains: `"${key}"` } } }),
    responseKey: 'license',
  },
  'vehicle-type': {
    modelName: 'vehicleTypeDef',
    model: prisma.vehicleTypeDef,
    usage: (key, db = prisma) => db.vehicle.count({ where: { vehicleType: key } }),
    responseKey: 'vehicleType',
  },
  'trailer-type': {
    modelName: 'trailerTypeDef',
    model: prisma.trailerTypeDef,
    usage: (key, db = prisma) => db.trailer.count({ where: { trailerType: key } }),
    responseKey: 'trailerType',
  },
};

export const getConfig = (type: string): LookupConfig | null =>
  type in LOOKUP_CONFIGS ? LOOKUP_CONFIGS[type as LookupType] : null;
