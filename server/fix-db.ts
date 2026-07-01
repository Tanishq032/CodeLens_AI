import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
  await prisma.analysis.deleteMany({});
  console.log("Cleared analysis cache.");
}
main().finally(() => prisma.$disconnect());
