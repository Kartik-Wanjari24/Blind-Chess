# Phase 8 Manual Testing Guide

**Version:** 1.0  
**Date:** 2026-12-29  
**Status:** ⚠️ Testing cannot proceed until MatchLobbyPage integration is complete

---

## Prerequisites

### Environment Setup
- ✅ Backend server running on `http://localhost:5000`
- ✅ Frontend dev server running on `http://localhost:5173`
- ✅ Database migrations applied (`npm run prisma:migrate`)
- ✅ Demo accounts seeded

### Demo Accounts
```
Account 1:
Email: demo1@blindchess.local
Password: Demo123!

Account 2:
Email: demo2@blindchess.local
Password: Demo123!
```

### Testing Tools Required
- 2 browser sessions (Chrome recommended)
  - Session 1: Normal window
  - Session 2: Incognito/Private window
- Working webcam
- Opaque blindfold (black cloth, sleep mask, or similar)
- Good lighting conditions
- Notebook for recording results

---

## Test Suite Overview

| Category | Tests | Estimated Time |
|----------|-------|----------------|
| Camera Setup | 7 tests | 15 minutes |
| Detection Logic | 9 tests | 30 minutes |
| Multiplayer Flow | 10 tests | 45 minutes |
| Edge Cases | 6 tests | 30 minutes |
| **Total** | **32 tests** | **~2 hours** |

---

## 1. Camera Setup Tests

### Test 1.1: Camera Permission Granted
**Objective:** Verify camera initializes when permission is granted

**Steps:**
1. Login as demo1@blindchess.local in Session 1
2. Create a new match
3. Open Session 2, login as demo2@blindchess.local
4. Join the match using room code
5. Wait for match status to become VERIFICATION_PENDING
6. Click "Start Camera Verification"
7. When browser prompts for camera permission, click "Allow"

**Expected Result:**
- ✅ Camera feed appears in preview window
- ✅ Face detection initializes (may see face outline overlay)
- ✅ No error messages
- ✅ Status shows "FACE_NOT_DETECTED" or "EYES_VISIBLE" depending on positioning

**Record Result:** [ ] PASS [ ] FAIL  
**Notes:**

---

### Test 1.2: Camera Permission Denied
**Objective:** Verify graceful handling when permission is denied

**Steps:**
1. Clear browser permissions for the site
2. Repeat Test 1.1 steps 1-6
3. When browser prompts for camera permission, click "Block" or "Deny"

**Expected Result:**
- ✅ Error message: "Camera permission denied. Please allow camera access to continue."
- ✅ Current state shows "CAMERA_ERROR"
- ✅ Instructions to enable camera in browser settings
- ✅ No camera feed visible

**Record Result:** [ ] PASS [ ] FAIL  
**Notes:**

---

### Test 1.3: No Camera Available
**Objective:** Verify handling when no camera device exists

**Steps:**
1. Physically disconnect webcam (if external)
2. OR disable camera in OS settings
3. Attempt to start verification

**Expected Result:**
- ✅ Error message: "No camera found. Please connect a webcam."
- ✅ Current state shows "CAMERA_ERROR"
- ✅ Application doesn't crash

**Record Result:** [ ] PASS [ ] FAIL  
**Notes:**

---

### Test 1.4: Camera Disconnected During Verification
**Objective:** Verify handling of mid-verification camera loss

**Steps:**
1. Start verification with camera working
2. Face visible, eyes visible state achieved
3. Physically disconnect camera OR disable in OS
4. Observe behavior

**Expected Result:**
- ✅ State changes to "CAMERA_ERROR" or "FACE_NOT_DETECTED"
- ✅ Verification does not complete successfully
- ✅ Error message displayed
- ✅ No browser crash

**Record Result:** [ ] PASS [ ] FAIL  
**Notes:**

---

### Test 1.5: Camera Cleanup on Component Unmount
**Objective:** Verify camera resources are released

**Steps:**
1. Start verification with camera active
2. Camera light is ON (physical indicator on webcam)
3. Click "Stop & Go Back"
4. Observe camera light

**Expected Result:**
- ✅ Camera light turns OFF
- ✅ No console errors
- ✅ Can restart camera verification without issues

**Record Result:** [ ] PASS [ ] FAIL  
**Notes:**

---

### Test 1.6: Multiple Faces in Frame
**Objective:** Verify behavior with multiple faces

**Steps:**
1. Start verification
2. Position two people's faces in camera view
3. Observe detection behavior

**Expected Result:**
- ✅ MediaPipe Face Mesh configured for `maxNumFaces: 1`
- ✅ Should detect only one face (typically closest or most prominent)
- ✅ Behavior is consistent (doesn't flip between faces)

**Record Result:** [ ] PASS [ ] FAIL  
**Notes:**

---

### Test 1.7: Browser Tab Switched/Minimized
**Objective:** Verify camera continues or pauses appropriately

**Steps:**
1. Start verification with camera active
2. Switch to different browser tab
3. Wait 5 seconds
4. Return to verification tab

**Expected Result:**
- ✅ Camera feed resumes
- ✅ Detection continues or restarts appropriately
- ✅ No crash or freeze

**Record Result:** [ ] PASS [ ] FAIL  
**Notes:**

---

## 2. Detection Logic Tests

### Test 2.1: No Face in Frame
**Objective:** Verify detection when face is not visible

**Steps:**
1. Start verification
2. Move completely out of camera view
3. Observe status for 5 seconds

**Expected Result:**
- ✅ Status: "FACE_NOT_DETECTED"
- ✅ Message: "Please position your face in front of the camera"
- ✅ Detection confidence: 0
- ✅ Verification does NOT complete

**Record Result:** [ ] PASS [ ] FAIL  
**Notes:**

---

### Test 2.2: Face Partially Visible
**Objective:** Verify detection with partial face

**Steps:**
1. Start verification
2. Position face so only half is visible (cover one side with hand)
3. Observe status

**Expected Result:**
- ✅ Either "FACE_NOT_DETECTED" or "UNKNOWN" state
- ✅ OR successfully detects if enough landmarks visible
- ✅ Should be consistent over 3 seconds

**Record Result:** [ ] PASS [ ] FAIL  
**Notes:**

---

### Test 2.3: Eyes Open and Visible
**Objective:** Verify detection of uncovered eyes

**Steps:**
1. Start verification
2. Position face in frame
3. Keep eyes wide open
4. Maintain for 5 seconds

**Expected Result:**
- ✅ Status: "EYES_VISIBLE"
- ✅ Message: "Eyes detected - Please cover your eyes with an opaque blindfold"
- ✅ Icon: 👀
- ✅ Color: Red/Error
- ✅ Verification does NOT complete
- ✅ Left Eye EAR > 0.20
- ✅ Right Eye EAR > 0.20

**Record Result:** [ ] PASS [ ] FAIL  
**EAR Values:** Left: ____ Right: ____  
**Notes:**

---

### Test 2.4: Eyes Closed (Critical Test)
**Objective:** Verify that closed eyes do not pass as covered eyes

⚠️ **Known Issue:** This may incorrectly pass due to BUG-004

**Steps:**
1. Start verification
2. Position face in frame
3. Close eyes gently (simulate sleep)
4. Keep closed for 5 seconds

**Expected Result (Desired):**
- ❌ Should NOT pass verification
- ❌ Should show "EYES_CLOSED" state
- ❌ Should require actual opaque covering

**Actual Result (Current Implementation):**
- ⚠️ May show "EYES_COVERED" if EAR < 0.05
- ⚠️ May complete verification incorrectly
- ⚠️ This is a known limitation documented in audit

**Record Result:** [ ] PASS [ ] FAIL  
**EAR Values:** Left: ____ Right: ____  
**Notes on actual behavior:**

---

### Test 2.5: One Eye Covered
**Objective:** Verify partial coverage detection

**Steps:**
1. Start verification
2. Cover only left eye with hand
3. Keep right eye open
4. Observe for 5 seconds

**Expected Result:**
- ✅ Should NOT complete verification
- ✅ Likely shows "UNKNOWN" or "EYES_VISIBLE"
- ✅ Left Eye EAR should be low, Right Eye EAR high

**Record Result:** [ ] PASS [ ] FAIL  
**EAR Values:** Left: ____ Right: ____  
**Notes:**

---

### Test 2.6: Both Eyes Covered with Opaque Blindfold (Primary Test)
**Objective:** Verify successful blindfold detection

**Steps:**
1. Start verification
2. Position face in frame with eyes visible
3. Put on opaque blindfold (black sleep mask, cloth, etc.)
4. Ensure blindfold completely covers both eyes
5. Keep face visible to camera
6. Maintain for 5+ seconds

**Expected Result:**
- ✅ Status transitions: EYES_VISIBLE → EYES_COVERED
- ✅ Message: "Eyes covered detected - Verifying..."
- ✅ After ~3 seconds of consistency: Verification completes
- ✅ Success toast/message appears
- ✅ Both EAR values < 0.05
- ✅ Confidence ≥ 0.75

**Record Result:** [ ] PASS [ ] FAIL  
**Time to verify:** ____ seconds  
**Final Confidence:** ____  
**EAR Values:** Left: ____ Right: ____  
**Notes:**

---

### Test 2.7: Wearing Normal Glasses
**Objective:** Verify glasses don't block verification or cause false positive

**Steps:**
1. Wear prescription glasses or sunglasses (not fully opaque)
2. Start verification
3. Keep eyes open with glasses on

**Expected Result:**
- ✅ Should show "EYES_VISIBLE" (can see through glasses)
- ✅ Should NOT falsely detect as covered
- ✅ Landmark confidence should remain high

**Record Result:** [ ] PASS [ ] FAIL  
**Notes:**

---

### Test 2.8: Poor Lighting Conditions
**Objective:** Verify behavior in low light

**Steps:**
1. Dim room lights significantly
2. Start verification
3. Attempt to verify with blindfold

**Expected Result:**
- ⚠️ May show "UNKNOWN" state due to low confidence
- ⚠️ May fail to detect face reliably
- ✅ Should NOT falsely verify
- ✅ Should provide helpful error message

**Record Result:** [ ] PASS [ ] FAIL  
**Notes:**

---

### Test 2.9: Temporal Consistency Check
**Objective:** Verify 3-second consistency requirement

**Steps:**
1. Start verification with eyes visible
2. Put on blindfold
3. Remove blindfold after 1 second
4. Put back on for another 1 second
5. Repeat (never staying covered for 3 full seconds)

**Expected Result:**
- ✅ Verification should NOT complete
- ✅ Requires sustained 3 seconds of EYES_COVERED state
- ✅ Brief moments don't trigger verification

**Record Result:** [ ] PASS [ ] FAIL  
**Notes:**

---

## 3. Multiplayer Flow Tests

⚠️ **Requires MatchLobbyPage integration to be complete**

### Test 3.1: Basic Two-Player Verification
**Objective:** Verify complete two-player verification flow

**Setup:**
- Session 1: demo1@blindchess.local
- Session 2: demo2@blindchess.local

**Steps:**
1. Session 1: Create match
2. Session 2: Join match with room code
3. Both sessions should show VERIFICATION_PENDING status
4. Session 1: Click "Start Camera Verification"
5. Session 1: Complete verification with blindfold
6. Session 2: Observe opponent status
7. Session 2: Start and complete verification
8. Both sessions: Verify match status changes to READY
9. Either player: Click "Start Game"

**Expected Result:**
- ✅ After Player 1 verifies: Match stays in VERIFICATION_PENDING
- ✅ Player 2 sees "Opponent verified" indicator
- ✅ After Player 2 verifies: Match changes to READY
- ✅ Both players can see READY status
- ✅ Game starts successfully
- ✅ Match status becomes IN_PROGRESS

**Record Result:** [ ] PASS [ ] FAIL  
**Notes:**

---

### Test 3.2: Only One Player Verifies
**Objective:** Ensure game cannot start with only one player verified

**Steps:**
1. Create and join match (both players)
2. Player 1: Complete verification
3. Player 1: Try to click "Start Game"

**Expected Result:**
- ✅ "Start Game" button is disabled OR
- ✅ Error message: "Cannot start game. Both players must complete verification first"
- ✅ Match status remains VERIFICATION_PENDING

**Record Result:** [ ] PASS [ ] FAIL  
**Notes:**

---

### Test 3.3: Both Players Skip Verification
**Objective:** Verify casual mode (unverified match)

**Steps:**
1. Create and join match (both players)
2. Player 1: Click "Skip Verification"
3. Observe status
4. Player 2: Click "Skip Verification"
5. Observe status change
6. Try to start game

**Expected Result:**
- ✅ After Player 1 skips: Match stays VERIFICATION_PENDING
- ✅ After Player 2 skips: Match changes to READY
- ✅ Game can start
- ✅ No verification enforcement during gameplay
- ✅ Both verifications marked as SKIPPED in database

**Record Result:** [ ] PASS [ ] FAIL  
**Notes:**

---

### Test 3.4: One Skips, One Verifies
**Objective:** Mixed verification should not allow game start

**Steps:**
1. Create and join match
2. Player 1: Skip verification
3. Player 2: Complete verification

**Expected Result:**
- ✅ Match does NOT transition to READY
- ✅ Both must skip OR both must verify
- ✅ Clear error message shown

**Record Result:** [ ] PASS [ ] FAIL  
**Notes:**

---

### Test 3.5: Player Disconnects During Verification
**Objective:** Handle player disconnect gracefully

**Steps:**
1. Create and join match
2. Player 1: Start verification (in progress)
3. Player 1: Close browser tab
4. Player 2: Observe

**Expected Result:**
- ✅ Player 2 sees player disconnect indicator
- ✅ Match may transition to CANCELLED or DISCONNECTED
- ✅ No crash
- ✅ Clear message about what happened

**Record Result:** [ ] PASS [ ] FAIL  
**Notes:**

---

### Test 3.6: Verification Timeout (5 Minutes)
**Objective:** Verify expiration handling

**Steps:**
1. Create and join match
2. Player 1: Start verification
3. Wait 5+ minutes without completing
4. Try to submit verification

**Expected Result:**
- ✅ Error message: "Verification session expired"
- ✅ Status changes to EXPIRED
- ✅ Player can restart verification
- ✅ Timer/countdown visible in UI (nice to have)

**Record Result:** [ ] PASS [ ] FAIL  
**Notes:**

---

### Test 3.7: Player Leaves Match Before Verification
**Objective:** Verify leave match functionality

**Steps:**
1. Create and join match
2. Player 2: Click "Leave Match" before verifying

**Expected Result:**
- ✅ Player 2 successfully leaves
- ✅ Match returns to WAITING status for Player 1
- ✅ Player 1 can wait for new player
- ✅ No error or crash

**Record Result:** [ ] PASS [ ] FAIL  
**Notes:**

---

### Test 3.8: Creator Cancels Match During Verification
**Objective:** Verify cancellation during verification

**Steps:**
1. Create and join match
2. Both players start verification (in progress)
3. Creator: Cancel match

**Expected Result:**
- ✅ Match cancelled successfully
- ✅ Both players redirected or notified
- ✅ Verification sessions cleaned up

**Record Result:** [ ] PASS [ ] FAIL  
**Notes:**

---

### Test 3.9: Restart Verification After Failure
**Objective:** Verify retry functionality

**Steps:**
1. Create and join match
2. Player 1: Start verification
3. Player 1: Stop verification before completing
4. Player 1: Restart verification
5. Player 1: Complete successfully

**Expected Result:**
- ✅ Can restart verification without issues
- ✅ New verification token generated
- ✅ Previous session cleaned up
- ✅ Completion works normally

**Record Result:** [ ] PASS [ ] FAIL  
**Notes:**

---

### Test 3.10: Verification Status Polling
**Objective:** Verify opponent status updates

**Steps:**
1. Create and join match
2. Player 1: Complete verification
3. Player 2: Wait without taking action
4. Observe if Player 2's UI updates to show Player 1 is verified

**Expected Result:**
- ✅ Player 2 sees "Opponent verified" within ~3 seconds
- ✅ Polling happens automatically
- ✅ No manual refresh required

**Record Result:** [ ] PASS [ ] FAIL  
**Latency:** ____ seconds  
**Notes:**

---

## 4. Edge Case Tests

### Test 4.1: Network Disconnection During Verification
**Objective:** Handle offline scenario

**Steps:**
1. Start verification
2. Complete blindfold verification (locally detected)
3. Disable network before submission completes
4. Observe

**Expected Result:**
- ✅ Error message about network failure
- ✅ Verification not marked as complete
- ✅ Can retry when network restored

**Record Result:** [ ] PASS [ ] FAIL  
**Notes:**

---

### Test 4.2: Concurrent Verification by Both Players
**Objective:** Verify simultaneous verification works

**Steps:**
1. Create and join match
2. Both players: Click "Start Verification" simultaneously
3. Both players: Complete verification at same time

**Expected Result:**
- ✅ Both verifications process successfully
- ✅ No race condition errors
- ✅ Match transitions to READY
- ✅ No duplicate verification records

**Record Result:** [ ] PASS [ ] FAIL  
**Notes:**

---

### Test 4.3: Invalid/Expired Token Submission
**Objective:** Verify token validation

**Steps:**
1. Start verification (get token)
2. Use browser dev tools to modify token before submission
3. OR wait for expiration (5+ minutes)
4. Try to submit

**Expected Result:**
- ✅ Error: "Invalid verification token" or "Verification session expired"
- ✅ Verification not accepted
- ✅ Can restart verification

**Record Result:** [ ] PASS [ ] FAIL  
**Notes:**

---

### Test 4.4: Multiple Browser Windows for Same User
**Objective:** Prevent duplicate sessions

**Steps:**
1. Login as demo1 in two different windows
2. Create match in Window 1
3. Try to create/join match in Window 2

**Expected Result:**
- ✅ Error: "You already have an active match"
- ✅ Only one active match per user
- ✅ No verification conflicts

**Record Result:** [ ] PASS [ ] FAIL  
**Notes:**

---

### Test 4.5: Browser Compatibility
**Objective:** Test multiple browsers

**Browsers to Test:**
- [ ] Chrome (Primary)
- [ ] Firefox
- [ ] Edge
- [ ] Safari (may have MediaPipe limitations)

**For Each Browser:**
1. Complete basic verification flow
2. Note any differences or issues

**Record Results:**

**Chrome:**  
Version: ________  
Result: [ ] PASS [ ] FAIL  
Notes:

**Firefox:**  
Version: ________  
Result: [ ] PASS [ ] FAIL  
Notes:

**Edge:**  
Version: ________  
Result: [ ] PASS [ ] FAIL  
Notes:

**Safari:**  
Version: ________  
Result: [ ] PASS [ ] FAIL  
Notes:

---

### Test 4.6: Mobile Browser (Stretch)
**Objective:** Test on mobile devices

**Steps:**
1. Access application on mobile browser
2. Attempt verification flow
3. Note any issues with mobile camera API

**Expected Result:**
- ⚠️ May have limitations
- ⚠️ Mobile MediaPipe support varies
- ✅ Should at least fail gracefully

**Device:**  
Browser:  
Result: [ ] PASS [ ] FAIL  
Notes:

---

## Test Results Summary

**Total Tests:** 32  
**Passed:** ____  
**Failed:** ____  
**Skipped:** ____  
**Pass Rate:** ____%

### Critical Issues Found
1. 
2. 
3. 

### Medium Issues Found
1. 
2. 
3. 

### Notes and Observations



### Recommendations



---

## Known Limitations (Expected Behavior)

These are NOT bugs - they are documented limitations:

1. **EAR-Based Detection**
   - Closed eyes may pass as covered eyes (BUG-004)
   - This is a heuristic, not cryptographic proof
   - Acceptable for honor-system accessibility application

2. **Client-Side Verification**
   - Frontend code can be modified by determined user
   - No server-side camera validation possible
   - Trust-based system by design

3. **MediaPipe Limitations**
   - Lighting and angle sensitive
   - No explicit occlusion detection
   - Requires modern browser with WebRTC

4. **Polling Latency**
   - 3-second delay in opponent status updates
   - Acceptable without WebSocket implementation

---

## Test Sign-Off

**Tester Name:** _________________________  
**Date:** _________________________  
**Overall Assessment:** [ ] READY FOR PRODUCTION [ ] NEEDS WORK [ ] BLOCKED  

**Comments:**





---

*Guide Version: 1.0*  
*Last Updated: 2026-12-29*
