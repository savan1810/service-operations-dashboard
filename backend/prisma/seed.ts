import { PrismaClient } from '@prisma/client';
import { cleanUsage } from '../src/data/clean-usage';
import rawData from '../../data/service-usage.json';

const prisma = new PrismaClient();

async function main() {
  const result = cleanUsage(rawData);
  await prisma.$transaction([
    prisma.serviceUsage.deleteMany(),
    prisma.quarantinedRecord.deleteMany(),
    prisma.serviceUsage.createMany({ data: result.valid.map((row) => ({ ...row, date: new Date(`${row.date}T00:00:00.000Z`) })) }),
    prisma.quarantinedRecord.createMany({ data: result.quarantined.map((item) => ({ reason: item.reason, raw: item.raw })) }),
  ]);
  console.log(`Seeded ${result.valid.length} validated records; quarantined ${result.quarantined.length}.`);
}
main().finally(() => prisma.$disconnect());
