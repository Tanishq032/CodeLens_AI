import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
  const analysis = await prisma.analysis.findFirst({
    orderBy: { createdAt: 'desc' },
    include: { results: true }
  });
  console.log(JSON.stringify(analysis?.results, null, 2));
}
main().finally(() => prisma.$disconnect());
