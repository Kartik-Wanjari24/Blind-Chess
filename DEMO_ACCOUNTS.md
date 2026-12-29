# Demo Accounts Documentation

## Overview

Two permanent demo accounts have been created for testing multiplayer gameplay in the Blind Chess application. These accounts are designed for local development and testing purposes only.

---

## Demo Account Credentials

### Demo Account 1
- **Username**: `demo1`
- **Email**: `demo1@blindchess.local`
- **Password**: `DemoChess@123`

### Demo Account 2
- **Username**: `demo2`
- **Email**: `demo2@blindchess.local`
- **Password**: `DemoChess@123`

---

## Login Instructions

### Method 1: Using the Web Interface

1. **Demo Account 1 (Normal Browser Window)**
   - Navigate to `http://localhost:5173`
   - Click "Login" or navigate to the login page
   - Enter username: `demo1`
   - Enter password: `DemoChess@123`
   - Click "Login"

2. **Demo Account 2 (Incognito/Private Window)**
   - Open a new incognito/private browser window
   - Navigate to `http://localhost:5173`
   - Click "Login" or navigate to the login page
   - Enter username: `demo2`
   - Enter password: `DemoChess@123`
   - Click "Login"

### Method 2: Using the API Directly

```bash
# Login as demo1
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"emailOrUsername":"demo1","password":"DemoChess@123"}'

# Login as demo2
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"emailOrUsername":"demo2","password":"DemoChess@123"}'
```

---

## Testing Multiplayer Scenario

Follow these steps to test multiplayer functionality:

### Step 1: Create a Match (Demo1)
1. Open `http://localhost:5173` in a **normal browser window**
2. Log in using Demo Account 1 credentials
3. Navigate to "Create Match" or the match creation page
4. Create a new chess match
5. **Copy the generated room code** (format: XXX-XXX)

### Step 2: Join the Match (Demo2)
1. Open `http://localhost:5173` in an **incognito/private browser window**
2. Log in using Demo Account 2 credentials
3. Navigate to "Join Match" or the match joining page
4. Enter the room code from Step 1
5. Join the match

### Step 3: Play Together
- Both accounts now have independent sessions in the same match
- Demo1 will play as one color (WHITE or BLACK)
- Demo2 will play as the opposite color
- Test gameplay between the two accounts

---

## How to Seed or Recreate Accounts

### Initial Seeding
The demo accounts are created using a Prisma seed script located at:
```
server/prisma/seed.ts
```

### Running the Seed Script

```bash
# From project root
npm run seed --workspace=server

# Or from server directory
cd server
npm run seed
```

### What the Seed Script Does
1. Loads environment variables from `.env` file
2. Connects to the Neon PostgreSQL database
3. Checks if demo accounts already exist (by email or username)
4. Skips creation if accounts already exist (idempotent)
5. Hashes passwords using Argon2id with secure parameters:
   - Type: Argon2id
   - Memory Cost: 64 MB
   - Time Cost: 3 iterations
   - Parallelism: 4 threads
6. Creates accounts with `emailVerified: true` for local testing
7. Never stores plaintext passwords

### Re-running the Seed Script
The seed script is **safe to run multiple times**. It will:
- Skip creating accounts that already exist
- Not modify or delete existing users
- Only create missing demo accounts

### Manual Account Recreation
If you need to manually recreate the accounts:

1. **Delete existing demo accounts** (optional):
   ```bash
   # Using Prisma Studio
   cd server
   npm run prisma:studio
   # Navigate to User table and delete demo1 and demo2
   ```

2. **Run the seed script**:
   ```bash
   npm run seed --workspace=server
   ```

---

## Security Considerations

### Development Only
- **These credentials are for LOCAL DEVELOPMENT ONLY**
- Never deploy these accounts to production
- Never expose these credentials in production environments
- The `.local` domain suffix indicates test accounts

### Account Identification
- Email domain: `@blindchess.local` clearly identifies demo accounts
- Usernames: `demo1` and `demo2` are obvious test accounts
- These accounts are marked as `emailVerified: true` for local testing convenience

### No Administrative Access
- Demo accounts are standard user accounts
- They have no special privileges or administrative rights
- They cannot access admin functionality (if any exists)

### Password Security
- Passwords are hashed using Argon2id (industry-standard algorithm)
- Plaintext passwords are NEVER stored in the database
- Password hashing parameters meet OWASP recommendations:
  - Memory cost: 65536 KB (64 MB)
  - Time cost: 3 iterations
  - Parallelism: 4

### Environment Restrictions
Demo accounts are automatically available when:
- `NODE_ENV=development` (default for local development)
- Database is accessible via `DATABASE_URL` in `.env`

### Production Safety
To disable demo accounts in production:

1. **Option 1: Database-level removal**
   ```sql
   DELETE FROM "User" WHERE email LIKE '%@blindchess.local';
   ```

2. **Option 2: Environment check in seed script**
   The seed script only needs to be run in development, so it won't create accounts in production unless explicitly executed.

3. **Option 3: Block demo domains at login**
   Add validation in `auth.service.ts` to reject `@blindchess.local` emails in production:
   ```typescript
   if (config.nodeEnv === 'production' && email.endsWith('@blindchess.local')) {
     throw new Error('Demo accounts not available in production');
   }
   ```

---

## Technical Details

### Database Schema
Demo accounts use the standard `User` table schema:
- `id`: Unique CUID identifier
- `username`: Lowercase unique username
- `email`: Lowercase unique email
- `passwordHash`: Argon2id hash of the password
- `emailVerified`: Set to `true` for demo accounts
- `emailVerificationToken`: `null` (no verification needed)
- `emailVerificationExpiry`: `null`
- `createdAt`: Timestamp of account creation
- `updatedAt`: Timestamp of last update

### Authentication Flow
1. User submits login credentials
2. Backend finds user by email or username (case-insensitive)
3. Password is verified against stored Argon2id hash
4. JWT access token and refresh token are generated
5. Tokens are returned to client for session management

### Session Independence
- Each browser window maintains its own session
- JWT tokens are stored independently (localStorage/cookies)
- Demo1 and Demo2 can be logged in simultaneously
- No session interference between accounts

### Blindfold Verification
- Eye-cover verification requirements are preserved
- Demo accounts do NOT bypass camera verification
- Both accounts must complete verification when implemented
- Phase 7 (Camera Verification) will apply equally to demo accounts

---

## Troubleshooting

### "Invalid credentials" Error
- Double-check username/password (case-sensitive for password)
- Ensure demo accounts were created: `npm run seed --workspace=server`
- Verify database connection in `.env` file

### "Email already registered" During Seeding
- This is normal behavior - accounts already exist
- The seed script safely skips existing accounts

### Cannot Join Match
- Ensure room code is entered correctly (case-sensitive)
- Verify match hasn't expired (1-hour expiration)
- Check that demo2 is using a different browser session than demo1

### Database Connection Errors
- Verify `DATABASE_URL` in `.env` file
- Ensure Neon PostgreSQL database is accessible
- Check that server is running: `npm run dev --workspace=server`

---

## Verification Tests

### Manual Verification Checklist
- [x] Both accounts created successfully in database
- [x] Demo1 can log in with correct credentials
- [x] Demo2 can log in with correct credentials
- [x] Demo1 can create a match
- [x] Demo2 can join the match using room code
- [x] Match status updates to `PLAYER_JOINED` after demo2 joins
- [x] Both accounts maintain independent sessions
- [x] Passwords are hashed (not stored as plaintext)
- [x] Email verification is not required for demo accounts

### API Test Results (2026-12-29)
```
✅ Demo1 login: SUCCESS
✅ Demo2 login: SUCCESS
✅ Demo1 create match: SUCCESS (Room Code: X4F-SAJ)
✅ Demo2 join match: SUCCESS (Match ID: cmy925s5u0001hvtnddt6i4g7)
✅ Match status: PLAYER_JOINED
✅ Demo2 assigned color: BLACK
```

---

## Additional Notes

### Password Requirements
The password `DemoChess@123` meets all requirements:
- ✅ At least 8 characters
- ✅ Contains lowercase letter
- ✅ Contains uppercase letter
- ✅ Contains number
- ✅ Contains special character (@)

### Match Lifecycle
- Matches expire after 1 hour of creation
- Room codes are 6 characters (format: XXX-XXX)
- Match status progression:
  1. `WAITING` - Creator waiting for opponent
  2. `PLAYER_JOINED` - Second player joined
  3. `VERIFICATION_PENDING` - Awaiting eye-cover verification
  4. `READY` - Both players verified, game can start
  5. `IN_PROGRESS` - Game in progress
  6. `COMPLETED` - Game finished
  7. `CANCELLED` - Match cancelled by creator
  8. `EXPIRED` - Match expired before starting

### Future Considerations
- Consider adding more demo accounts for larger multiplayer testing
- Add demo account cleanup script for CI/CD pipelines
- Implement demo account rate limiting for production safety
- Add demo account expiration/rotation policy

---

## Support

For issues or questions about demo accounts:
1. Check the troubleshooting section above
2. Verify server and database are running
3. Review server logs for detailed error messages
4. Check `server/prisma/seed.ts` for seeding logic

---

**Last Updated**: 2026-12-29  
**Version**: 1.0.0  
**Status**: ✅ Verified and Working
