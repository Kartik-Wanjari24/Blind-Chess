import { PrismaClient } from '@prisma/client';
import { MatchService } from '../src/services/match.service.js';

const prisma = new PrismaClient();

async function testCreateMatch() {
  try {
    console.log('=== Testing Match Creation Fix ===\n');
    console.log(`Current time: ${new Date().toISOString()}\n`);

    // Get demo1 user
    const demo1 = await prisma.user.findUnique({
      where: { email: 'demo1@blindchess.local' },
    });

    if (!demo1) {
      console.error('Demo1 user not found');
      return;
    }

    console.log(`Testing match creation for user: ${demo1.username} (${demo1.email})\n`);

    // Check active matches before
    const activeMatchesBefore = await prisma.match.findMany({
      where: {
        OR: [
          { creatorId: demo1.id },
          { players: { some: { userId: demo1.id } } },
        ],
        status: {
          in: ['WAITING', 'PLAYER_JOINED', 'VERIFICATION_PENDING', 'READY', 'IN_PROGRESS'],
        },
      },
    });

    console.log(`Active matches BEFORE createMatch call: ${activeMatchesBefore.length}`);
    for (const match of activeMatchesBefore) {
      console.log(`  - Match ${match.roomCode}: Status ${match.status}, Expires: ${match.expiresAt.toISOString()}`);
    }
    console.log('');

    // Try to create a new match
    console.log('Attempting to create a new match...\n');
    const result = await MatchService.createMatch(demo1.id);

    console.log('✓ Match created successfully!');
    console.log(`  Match ID: ${result.match.id}`);
    console.log(`  Room Code: ${result.formattedRoomCode}`);
    console.log(`  Status: ${result.match.status}`);
    console.log(`  Expires At: ${result.match.expiresAt.toISOString()}\n`);

    // Check active matches after
    const activeMatchesAfter = await prisma.match.findMany({
      where: {
        OR: [
          { creatorId: demo1.id },
          { players: { some: { userId: demo1.id } } },
        ],
        status: {
          in: ['WAITING', 'PLAYER_JOINED', 'VERIFICATION_PENDING', 'READY', 'IN_PROGRESS'],
        },
      },
    });

    console.log(`Active matches AFTER createMatch call: ${activeMatchesAfter.length}`);
    for (const match of activeMatchesAfter) {
      console.log(`  - Match ${match.roomCode}: Status ${match.status}, Expires: ${match.expiresAt.toISOString()}`);
    }
    console.log('');

    // Check expired matches
    const expiredMatches = await prisma.match.findMany({
      where: {
        OR: [
          { creatorId: demo1.id },
          { players: { some: { userId: demo1.id } } },
        ],
        status: 'EXPIRED',
      },
    });

    console.log(`Expired matches: ${expiredMatches.length}`);
    for (const match of expiredMatches) {
      console.log(`  - Match ${match.roomCode}: Expired at ${match.expiresAt.toISOString()}`);
    }

  } catch (error) {
    console.error('✗ Error creating match:', error instanceof Error ? error.message : error);
  } finally {
    await prisma.$disconnect();
  }
}

testCreateMatch();
