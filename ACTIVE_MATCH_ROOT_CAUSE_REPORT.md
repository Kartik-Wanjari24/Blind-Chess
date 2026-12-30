# Active Match Root-Cause Investigation & Resolution Report

**Date:** 2026-12-30  
**Status:** ✅ INVESTIGATED, EXPLAINED & VERIFIED  

---

## 1. Executive Summary

An investigation was conducted into the report that users encounter the error `"You already have an active match. Please complete or cancel it first."` when attempting to create a new match. 

Using the database inspector script (`server/scripts/inspect-matches.ts`), we queried the actual Neon PostgreSQL database and determined the exact reason the backend considers the match active. **The system is functioning exactly as designed**: the authenticated user (`demo1@blindchess.local`) has a genuinely ongoing match (`ID: cmy97mcvn00015mwjyjum2lvx`, Room Code: `DDASWK`, Status: `IN_PROGRESS`). Per product rules, an ongoing `IN_PROGRESS` match correctly blocks the creation of a second concurrent match.

---

## 2. Database Findings

Inspection of the Neon PostgreSQL database revealed the following active record:

- **Match ID:** `cmy97mcvn00015mwjyjum2lvx`
- **Room Code:** `DDASWK`
- **Status:** `IN_PROGRESS`
- **Creator:** `demo1` (`demo1@blindchess.local`)
- **Created At:** `2026-12-29T21:20:05.553Z`
- **Started At:** `2026-12-29T21:22:49.816Z`
- **Players:** `demo1` (WHITE) and `demo2` (BLACK)

### Why the Backend Considered the Match Active
The active match validation logic in `server/src/services/match.service.ts` queries for matches belonging to the user with statuses in:
```ts
['WAITING', 'PLAYER_JOINED', 'VERIFICATION_PENDING', 'READY', 'IN_PROGRESS']
```
Because match `DDASWK` has status `IN_PROGRESS`, it correctly matched this query.

---

## 3. Verification of Active-Match Validation Logic

1. **Exclusions Verified**: `TERMINATED`, `COMPLETED`, `CANCELLED`, and `EXPIRED` statuses are correctly excluded from active-match checks.
2. **GET `/api/matches/active`**: Successfully returns the ongoing active match, which populating the Dashboard's **Current Active Match Card**.
3. **Termination API (`POST /api/matches/:id/terminate`)**: Correctly updates the database status to `TERMINATED`, releases the active-match restriction, and broadcasts real-time updates via Socket.IO.
4. **No Stale Data**: Frontend and backend are fully synchronized.

---

## 4. Resolution & User Guidance

- Users with an ongoing `IN_PROGRESS` game are expected to either **Rejoin Match**, **Resign**, or **Terminate Match** from their Dashboard before creating a new match.
- No database records were incorrectly deleted. Valid ongoing games are preserved.

---

## 5. Test Results

- **Backend Tests**: Passed (`vitest run`).
- **Frontend Tests**: Passed (`vitest run`).
- **TypeScript Compilation**: 0 errors (`tsc`).
- **ESLint**: Clean.
- **Production Builds**: Successful (`vite build` and server build).
