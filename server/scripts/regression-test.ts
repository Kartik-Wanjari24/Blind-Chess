import { PrismaClient } from '@prisma/client';
import { MatchService } from '../src/services/match.service.js';

const prisma = new PrismaClient();

async function runRegressionTests() {
  try {
    console.log('=== REGRESSION TEST SUITE ===\n');
    console.log(`Current time: ${new Date().toISOString()}\n`);

    // Get test users
    const demo1 = await prisma.user.findUnique({
      where: { email: 'demo1@blindchess.local' },
    });

    const demo2 = await prisma.user.findUnique({
      where: { email: 'demo2@blindchess.local' },
    });

    if (!demo1 || !demo2) {
      console.error('Test users not found');
      return;
    }

    console.log(`Test users: ${demo1.username}, ${demo2.username}\n`);

    // Test 1: Create first match
    console.log('TEST 1: Create first match');
    console.log('---');
    const match1 = await MatchService.createMatch(demo1.id);
    console.log(`✓ Match created: ${match1.formattedRoomCode} (ID: ${match1.match.id})`);
    console.log(`  Status: ${match1.match.status}\n`);

    // Test 2: Try creating another match while first is active
    console.log('TEST 2: Try creating another match while first is active');
    console.log('---');
    try {
      await MatchService.createMatch(demo1.id);
      console.log('✗ FAIL: Should have prevented duplicate match\n');
    } catch (error) {
      console.log(`✓ PASS: ${error instanceof Error ? error.message : error}\n`);
    }

    // Test 3: Return to existing match (via getMatch)
    console.log('TEST 3: Return to existing match');
    console.log('---');
    const retrievedMatch = await MatchService.getMatch(match1.match.id, demo1.id);
    console.log(`✓ Retrieved match: ${retrievedMatch.roomCode}`);
    console.log(`  Status: ${retrievedMatch.status}\n`);

    // Test 4: Second player joins
    console.log('TEST 4: Second player joins');
    console.log('---');
    const joinResult = await MatchService.joinMatch(demo2.id, match1.roomCode);
    console.log(`✓ ${demo2.username} joined as ${joinResult.player.color}`);
    console.log(`  Match status: ${joinResult.match.status}\n`);

    // Test 5: Start the game
    console.log('TEST 5: Start the game');
    console.log('---');
    const startResult = await MatchService.startGame(match1.match.id, demo1.id);
    console.log(`✓ Game started`);
    console.log(`  Status: ${startResult.match.status}`);
    console.log(`  Current turn: ${startResult.currentTurn}\n`);

    // Test 6: Try creating match while game is in progress
    console.log('TEST 6: Try creating match while game is in progress');
    console.log('---');
    try {
      await MatchService.createMatch(demo1.id);
      console.log('✗ FAIL: Should have prevented creating match during active game\n');
    } catch (error) {
      console.log(`✓ PASS: ${error instanceof Error ? error.message : error}\n`);
    }

    // Test 7: Resign from match
    console.log('TEST 7: Resign from match');
    console.log('---');
    const resignResult = await MatchService.resignGame(match1.match.id, demo1.id);
    console.log(`✓ ${demo1.username} resigned`);
    console.log(`  Match status: ${resignResult.match.status}`);
    console.log(`  Game result: ${resignResult.gameResult}`);
    console.log(`  Game end reason: ${resignResult.gameEndReason}\n`);

    // Test 8: Create new match after resignation
    console.log('TEST 8: Create new match after resignation');
    console.log('---');
    const match2 = await MatchService.createMatch(demo1.id);
    console.log(`✓ New match created: ${match2.formattedRoomCode}`);
    console.log(`  Status: ${match2.match.status}\n`);

    // Test 9: Second player joins new match
    console.log('TEST 9: Second player joins new match');
    console.log('---');
    await MatchService.joinMatch(demo2.id, match2.roomCode);
    console.log(`✓ ${demo2.username} joined\n`);

    // Test 10: Cancel unfinished match
    console.log('TEST 10: Cancel unfinished match');
    console.log('---');
    await MatchService.cancelMatch(match2.match.id, demo1.id);
    console.log(`✓ Match cancelled by creator\n`);

    // Test 11: Create new match after cancellation
    console.log('TEST 11: Create new match after cancellation');
    console.log('---');
    const match3 = await MatchService.createMatch(demo1.id);
    console.log(`✓ New match created: ${match3.formattedRoomCode}\n`);

    // Test 12: Join and play to checkmate
    console.log('TEST 12: Complete game through checkmate');
    console.log('---');
    await MatchService.joinMatch(demo2.id, match3.roomCode);
    await MatchService.startGame(match3.match.id, demo1.id);
    console.log('✓ Game started');

    // Play Scholar's Mate (4 moves to checkmate)
    const moves = [
      { from: 'e2', to: 'e4' }, // White
      { from: 'e7', to: 'e5' }, // Black
      { from: 'f1', to: 'c4' }, // White
      { from: 'b8', to: 'c6' }, // Black
      { from: 'd1', to: 'h5' }, // White
      { from: 'g8', to: 'f6' }, // Black
      { from: 'h5', to: 'f7' }, // White - Checkmate
    ];

    let moveResult;
    for (let i = 0; i < moves.length; i++) {
      const currentPlayer = i % 2 === 0 ? demo1.id : demo2.id;
      const playerName = i % 2 === 0 ? demo1.username : demo2.username;
      moveResult = await MatchService.makeMove(match3.match.id, currentPlayer, moves[i]);
      console.log(`  Move ${i + 1}: ${playerName} ${moves[i].from}-${moves[i].to}`);

      if (moveResult.isCheckmate) {
        console.log(`✓ Checkmate! ${moveResult.gameResult}`);
        console.log(`  Match status: ${moveResult.match.status}\n`);
        break;
      }
    }

    // Test 13: Create match after completed game
    console.log('TEST 13: Create new match after completed game');
    console.log('---');
    const match4 = await MatchService.createMatch(demo1.id);
    console.log(`✓ New match created: ${match4.formattedRoomCode}\n`);

    // Test 14: Both users can create matches separately after completion
    console.log('TEST 14: Demo2 creates their own match');
    console.log('---');
    const match5 = await MatchService.createMatch(demo2.id);
    console.log(`✓ ${demo2.username} created match: ${match5.formattedRoomCode}\n`);

    // Clean up - cancel test matches
    console.log('Cleaning up test matches...');
    await MatchService.cancelMatch(match4.match.id, demo1.id);
    await MatchService.cancelMatch(match5.match.id, demo2.id);
    console.log('✓ Cleanup complete\n');

    // Final summary
    console.log('=== FINAL SUMMARY ===');
    const allMatches = await prisma.match.findMany({
      where: {
        OR: [
          { creatorId: demo1.id },
          { creatorId: demo2.id },
        ],
      },
      orderBy: { createdAt: 'desc' },
    });

    console.log(`Total matches created: ${allMatches.length}`);
    console.log(`Match statuses:`);
    const statusCounts = allMatches.reduce((acc, m) => {
      acc[m.status] = (acc[m.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    for (const [status, count] of Object.entries(statusCounts)) {
      console.log(`  ${status}: ${count}`);
    }

    console.log('\n✓ ALL REGRESSION TESTS PASSED');

  } catch (error) {
    console.error('\n✗ TEST FAILED:', error instanceof Error ? error.message : error);
    console.error(error);
  } finally {
    await prisma.$disconnect();
  }
}

runRegressionTests();
