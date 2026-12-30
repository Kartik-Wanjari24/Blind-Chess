import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function inspectMatches() {
  try {
    console.log('=== Inspecting Match Records ===\n');

    // Get all matches
    const allMatches = await prisma.match.findMany({
      include: {
        players: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                email: true,
              },
            },
          },
        },
        creator: {
          select: {
            id: true,
            username: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    console.log(`Total matches found: ${allMatches.length}\n`);

    for (const match of allMatches) {
      console.log(`Match ID: ${match.id}`);
      console.log(`Room Code: ${match.roomCode}`);
      console.log(`Status: ${match.status}`);
      console.log(`Creator: ${match.creator.username} (${match.creator.email})`);
      console.log(`Created At: ${match.createdAt.toISOString()}`);
      console.log(`Expires At: ${match.expiresAt.toISOString()}`);
      console.log(`Started At: ${match.startedAt?.toISOString() || 'N/A'}`);
      console.log(`Completed At: ${match.completedAt?.toISOString() || 'N/A'}`);
      console.log(`Game Result: ${match.gameResult || 'N/A'}`);
      console.log(`Game End Reason: ${match.gameEndReason || 'N/A'}`);
      console.log(`Current Turn: ${match.currentTurn || 'N/A'}`);
      console.log(`Players:`);
      for (const player of match.players) {
        console.log(`  - ${player.user.username} (${player.color})`);
      }
      console.log('---\n');
    }

    // Check for active matches per user
    console.log('\n=== Active Matches Per User ===\n');

    const users = await prisma.user.findMany({
      select: {
        id: true,
        username: true,
        email: true,
      },
    });

    for (const user of users) {
      const activeMatches = await prisma.match.findMany({
        where: {
          OR: [
            { creatorId: user.id },
            { players: { some: { userId: user.id } } },
          ],
          status: {
            in: ['WAITING', 'PLAYER_JOINED', 'VERIFICATION_PENDING', 'READY', 'IN_PROGRESS'],
          },
        },
        include: {
          players: true,
        },
      });

      console.log(`User: ${user.username} (${user.email})`);
      console.log(`Active matches: ${activeMatches.length}`);

      if (activeMatches.length > 0) {
        for (const match of activeMatches) {
          console.log(`  - Match ${match.id}: Status ${match.status}, Room ${match.roomCode}`);
        }
      }
      console.log('');
    }

  } catch (error) {
    console.error('Error inspecting matches:', error);
  } finally {
    await prisma.$disconnect();
  }
}

inspectMatches();
