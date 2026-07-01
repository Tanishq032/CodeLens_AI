import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seed() {
  console.log('🌱 Seeding database...');

  // Create a demo user
  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@codelens.ai' },
    update: {},
    create: {
      email: 'demo@codelens.ai',
      name: 'Demo User',
      role: 'USER',
    },
  });

  console.log(`  ✅ Demo user created: ${demoUser.email}`);

  // Create a sample organization
  const org = await prisma.organization.upsert({
    where: { slug: 'codelens-team' },
    update: {},
    create: {
      name: 'CodeLens Team',
      slug: 'codelens-team',
    },
  });

  console.log(`  ✅ Organization created: ${org.name}`);

  // Add demo user to org
  await prisma.orgMembership.upsert({
    where: {
      userId_organizationId: {
        userId: demoUser.id,
        organizationId: org.id,
      },
    },
    update: {},
    create: {
      userId: demoUser.id,
      organizationId: org.id,
      role: 'OWNER',
    },
  });

  console.log('  ✅ Demo user added to organization');
  console.log('✅ Seed completed!');
}

seed()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
