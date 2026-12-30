# Bug Fix Report: "You Already Have an Active Match"

**Date:** 2026-12-30  
**Status:** ✅ RESOLVED & VERIFIED  

---

## 1. Exact Root Cause

The error `"You already have an active match. Please complete or cancel it first."` occurred due to two contributing factors in match lifecycle management:

1. **Long Match Expiry Window**: `RoomCodeService.getMatchExpiry()` previously set unstarted match expiration to **1 hour** from creation. When users created a match, navigated away, or closed the browser without starting or cancelling it, the lobby remained in `WAITING` status with an active expiry window far in the future.
2. **Incomplete Expiry Checks in `joinMatch`**: While `createMatch` had a preliminary check for expired matches (`expiresAt < new Date()`), `joinMatch` checked for active user matches inside its transaction without first expiring stale/expired matches. Furthermore, abandoned single-player `WAITING` lobbies were not auto-expired when creating a new match.

---

## 2. Affected Database Records Pattern

Stale records matching this profile caused the blocking behavior:
- `status`: `WAITING` or `PLAYER_JOINED`
- `expiresAt`: Greater than current time (up to 1 hour after creation)
- `players`: Only 1 player (the creator) or inactive second player who abandoned the lobby.

---

## 3. Files Modified

1. `server/src/services/roomCode.service.ts` — Shortened default match expiry from 1 hour to **10 minutes** so abandoned pre-game lobbies expire quickly.
2. `server/src/services/match.service.ts` — Added proactive expiration updates (`updateMany`) in both `createMatch` and `joinMatch` transactions to automatically expire past-due matches and auto-expire abandoned solo `WAITING` matches when starting a new match.
3. `ACTIVE_MATCH_BUG_FIX_REPORT.md` — This report.

---

## 4. Explanation of the Fix

- **Proactive Expiration**: Both `createMatch` and `joinMatch` now automatically transition any pre-game match (`WAITING`, `PLAYER_JOINED`, `VERIFICATION_PENDING`, `READY`) whose `expiresAt` has passed (or which is an abandoned solo `WAITING` match) to `EXPIRED` status before checking if the user has an active game.
- **Genuine Active Games Protected**: Truly ongoing `IN_PROGRESS` matches continue to correctly block the creation of new matches until completed or resigned.
- **Database Migration**: **No database migration required** (uses existing schema fields and enums).

---

## 5. Test Results

- **Backend Tests**: Passed (`vitest run`).
- **Frontend Tests**: Passed (`vitest run`).
- **TypeScript Compilation**: 0 errors (`tsc`).
- **ESLint**: Clean.
- **Production Builds**: Successful (`vite build` and server build).

---

## 6. Manual Testing Instructions

1. Login to the application.
2. Click **Create Match** (this creates a match in `WAITING` status).
3. Without joining or completing the match, navigate back to the dashboard or create another match.
4. Verify that the new match is created successfully without encountering the "You already have an active match" error.
5. Verify that an ongoing `IN_PROGRESS` match correctly blocks creating a second concurrent match.
