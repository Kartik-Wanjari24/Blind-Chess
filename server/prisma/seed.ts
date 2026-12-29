import { PrismaClient } from '@prisma/client';
import argon2 from 'argon2';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from .env file
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const prisma = new PrismaClient();

const DEMO_ACCOUNTS = [
  {
    username: 'demo1',
    email: 'demo1@blindchess.local',
    password: 'DemoChess@123',
  },
  {
    username: 'demo2',
    email: 'demo2@blindchess.local',
    password: 'DemoChess@123',
  },
];

async function hashPassword(password: string): Promise<string> {
  return await argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 65536, // 64 MB
    timeCost: 3,
    parallelism: 4,
  });
}

async function main() {
  console.log('🌱 Seeding demo accounts...');

  for (const account of DEMO_ACCOUNTS) {
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: account.email.toLowerCase() },
          { username: account.username.toLowerCase() },
        ],
      },
    });

    if (existingUser) {
      console.log(`⏭️  Skipping ${account.username} - already exists`);
      continue;
    }

    const passwordHash = await hashPassword(account.password);

    await prisma.user.create({
      data: {
        username: account.username.toLowerCase(),
        email: account.email.toLowerCase(),
        passwordHash,
        emailVerified: true, // Auto-verify demo accounts for local testing
        emailVerificationToken: null,
        emailVerificationExpiry: null,
      },
    });

    console.log(`✅ Created demo account: ${account.username}`);
  }

  console.log('✨ Seeding complete!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
