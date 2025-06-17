// seed/delete-criteria.ts

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const criteriaId = '9d157487-aa49-491a-9a63-856cd80ebc52';

  await prisma.answer.deleteMany({
    where: { criteriaId },
  });

  await prisma.criteria.delete({
    where: { id: criteriaId },
  });

  console.log(`✅ Deleted criteria ${criteriaId} and all linked answers`);
}

main()
  .catch((e) => {
    console.error('❌ Error deleting criteria:', e);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
