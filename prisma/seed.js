const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const events = [
  { eventName: 'Singing', about: 'Solo or group singing performance.', askSongPreference: true },
  { eventName: 'Dancing', about: 'Show off your best dance moves.', askSongPreference: true },
  { eventName: 'Musical_Chair', about: 'A fun and classic game for everyone.' },
  { eventName: 'Memories_Sharing', about: 'Share your favorite memories with everyone.' },
];

async function main() {
  for (const event of events) {
    await prisma.activity.upsert({
      where: { eventName: event.eventName },
      update: {},
      create: event,
    });
  }
  console.log('Activities seeded.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
