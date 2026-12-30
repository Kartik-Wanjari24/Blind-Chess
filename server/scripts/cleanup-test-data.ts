import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function cleanup() {
  try {
    console.log('=== Cleaning up test data ===\n');

    // Get demo users
    const demo1 = await prisma.user.findUnique({
      where: { email: 'demo1@blindchess.local' },
    });

    const demo2 = await prisma.user.findUnique({
      where: { email: 'demo2@blindchess.local' },
    });

    if (!demo1 || !demo2) {
      console.error('Demo users not found');
      return;
    }

    // Cancel all active matches for demo users
    const activeMatches = await prisma.match.findMany({
      where: {
        OR: [
          { creatorId: { in: [demo1.id, demo2.id] } },
          { players: { some: { userId: { in: [demo1.id, demo2.id] } } } },
        ],
        status: {
          in: ['WAITING', 'PLAYER_JOINED', 'VERIFICATION_PENDING', 'READY', 'IN_PROGRESS'],
        },
      },
    });

    console.log(`Found ${activeMatches.length} active matches to cancel`);

    for (const match of activeMatches) {
      await prisma.match.update({
        where: { id: match.id },
        data: { status: 'CANCELLED' },
      });
      console.log(`  Cancelled match ${match.roomCode}`);
    }

    console.log('\n✓ Cleanup complete\n');

    // Show final state
    const allMatches = await prisma.match.findMany({
      where: {
        OR: [
          { creatorId: { in: [demo1.id, demo2.id] } },
          { players: { some: { userId: { in: [demo1.id, demo2.id] } } } },
        ],
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    console.log('Recent matches:');
    for (const match of allMatches) {
      console.log(`  ${match.roomCode}: ${match.status}`);
    }

  } catch (error) {
    console.error('Error during cleanup:', error);
  } finally {
    await prisma.$disconnect();
  }
}

cleanup();
