

# GeoAttend — Algorithms & User Journeys

A complete reference for every algorithm used in the app, plus end-to-end user journeys with each user action mapped to its technical effect.

---

## 📑 Table of Contents

1. [Algorithms Used](#algorithms-used)
   - 1.1 Haversine Geofence Algorithm
   - 1.2 Password Hashing (bcrypt)
   - 1.3 JWT Authentication
   - 1.4 Attendance Status Classification
   - 1.5 Attendance Percentage Calculation
   - 1.6 Location Permission State Machine
   - 1.7 GPS Status State Machine
2. [User Journeys](#user-journeys)
   - 2.1 First-Time User (Registration → First Attendance)
   - 2.2 Daily Returning User (Mark Today's Attendance)
   - 2.3 Viewing History
   - 2.4 Viewing Analytics
   - 2.5 Edge Case Journeys (denied permission, outside range, late)

---

# Algorithms Used

## 1.1 Haversine Geofence Algorithm

**Purpose:** Determine if a student's GPS location is within a defined classroom radius.

**Why it matters:** The Earth is a sphere, so we cannot use simple Pythagorean distance for lat/lng. The Haversine formula calculates the *great-circle distance* (shortest distance over the Earth's surface) between two points.

### Formula
```
a = sin²(Δφ/2) + cos(φ1) · cos(φ2) · sin²(Δλ/2)
c = 2 · atan2(√a, √(1−a))
d = R · c
```

Where:
- `φ1, φ2` = latitudes (in radians)
- `Δφ` = latitude difference
- `Δλ` = longitude difference
- `R` = Earth's radius (6,371,000 meters)
- `d` = distance in meters

### Implementation (`src/utils/geofence.js`)
```javascript
function getDistanceMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 +
            Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
            Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
```

### Geofence Check Logic
```
INPUT:  studentLat, studentLng, classLat, classLng, radius
1. distance ← Haversine(studentLat, studentLng, classLat, classLng)
2. IF distance ≤ radius THEN withinRange ← TRUE
   ELSE withinRange ← FALSE
3. RETURN { withinRange, distance }
```

### Example
- Classroom: `(-1.286389, 36.817223)`, radius `30m`
- Student A at `(-1.286400, 36.817210)` → distance ≈ 1.8m → **ALLOWED**
- Student B at `(-1.290000, 36.820000)` → distance ≈ 500m → **REJECTED**

### Complexity
**O(1)** — constant time per check. Suitable for real-time verification.

---

## 1.2 Password Hashing — bcrypt

**Purpose:** Securely store passwords. Never store raw passwords in the database.

**Why bcrypt:** It's slow by design (configurable cost factor), making brute-force attacks expensive. It also automatically generates a salt to prevent rainbow-table attacks.

### Process

**On Registration:**
```
INPUT: plaintext password
1. salt ← bcrypt.genSalt(10)
2. hash ← bcrypt.hash(password, salt)
3. STORE hash in database
```

**On Login:**
```
INPUT: plaintext password, stored hash
1. isValid ← bcrypt.compare(password, hash)
2. IF isValid → grant access
   ELSE → reject
```

### Implementation
```javascript
// Hash on register
const passwordHash = await bcrypt.hash(password, 10);

// Verify on login
const valid = await bcrypt.compare(password, user.password_hash);
```

The number `10` is the *cost factor* — it doubles work for each increment. `10` means 2^10 = 1024 iterations.

---

## 1.3 JWT (JSON Web Token) Authentication

**Purpose:** Issue stateless tokens that prove a user is logged in across requests, without storing sessions on the server.

### Structure
A JWT is three Base64-encoded parts separated by dots:
```
HEADER.PAYLOAD.SIGNATURE
```

- **Header:** Algorithm + token type (e.g., `HS256`)
- **Payload:** Claims (user ID, expiration, etc.)
- **Signature:** `HMAC_SHA256(base64(header) + "." + base64(payload), SECRET)`

### Process

**On Login (issuing the token):**
```
1. Verify user credentials
2. token ← JWT.sign({ id, studentId }, SECRET, { expiresIn: '7d' })
3. Return token to client
4. Client stores token in localStorage
```

**On Authenticated Request (verifying the token):**
```
1. Read 'Authorization: Bearer <token>' header
2. decoded ← JWT.verify(token, SECRET)
   - If signature invalid → reject (401)
   - If expired → reject (401)
3. Attach decoded.id to req.user
4. Proceed to route handler
```

### Why it's stateless
The server doesn't store the token. Every request carries its own proof of identity, signed with a secret only the server knows.

---

## 1.4 Attendance Status Classification

**Purpose:** Categorize an attendance event as `present`, `late`, or `absent` based on time.

### Logic
```
INPUT: classStartTime, currentTime
1. minutesLate ← (currentTime − classStartTime) in minutes
2. IF minutesLate < 0 → too early (reject, class hasn't started)
   ELSE IF minutesLate ≤ 10 → status ← 'present'
   ELSE IF minutesLate ≤ 30 → status ← 'late'
   ELSE → status ← 'absent' (auto-marked or rejected)
3. RETURN status
```

### Implementation
```javascript
const now = new Date();
const [startH, startM] = cls.start_time.split(':');
const classStart = new Date();
classStart.setHours(parseInt(startH), parseInt(startM), 0);
const minutesLate = (now - classStart) / 60000;
const status = minutesLate > 10 ? 'late' : 'present';
```

> **Absent** records are typically generated by a nightly cron job for any student who didn't mark attendance.

---

## 1.5 Attendance Percentage Calculation

**Purpose:** Compute an overall attendance rate for analytics.

### Formula
```
overallPercentage = ⌊ ((presentCount + lateCount) / totalClasses) × 100 ⌋
```

Late counts as attended (student was physically there, just late).

### Per-Class Breakdown
For each class:
```
classPercentage = ⌊ (attendedSessionsForClass / totalSessionsForClass) × 100 ⌋
```

### Implementation
```javascript
const total = records.length;
const present = records.filter(r => r.status === 'present').length;
const late = records.filter(r => r.status === 'late').length;
const overallPercentage = total
  ? Math.round(((present + late) / total) * 100)
  : 0;
```

---

## 1.6 Location Permission State Machine

**Purpose:** Manage the user's location permission lifecycle, mimicking native mobile OS behavior.

### States
```
not_asked → [user choice] → { always, while_using, once, denied }
```

### Transition Table

| Current State | Action | Next State | UI Effect |
|---------------|--------|------------|-----------|
| `not_asked` | App opens Mark Attendance | `not_asked` | Show permission modal |
| `not_asked` | User taps "Allow Always" | `always` | Proceed to GPS check |
| `not_asked` | User taps "While Using" | `while_using` | Proceed to GPS check |
| `not_asked` | User taps "Only This Time" | `once` | Proceed (reset to `not_asked` on logout) |
| `not_asked` | User taps "Don't Allow" | `denied` | Show denied screen |
| `denied` | User taps "Try Again" | `not_asked` | Show permission modal again |

### Pseudocode
```
function getFlowStep(permission, locationEnabled):
  IF permission == 'not_asked' → return 'permission'
  IF permission == 'denied' → return 'denied'
  IF hasPermission AND NOT locationEnabled → return 'location_off'
  return 'ready'
```

---

## 1.7 GPS Status State Machine

**Purpose:** Track the GPS verification lifecycle during the Mark Attendance flow.

### States
```
idle → checking → success | failed
```

### Transition Table

| State | Trigger | Next State |
|-------|---------|------------|
| `idle` | Permission granted + location enabled | `checking` |
| `checking` | `getCurrentPosition` resolves | `success` |
| `checking` | `getCurrentPosition` errors/times out | `failed` |
| `failed` | User retries | `checking` |

### Behavior per State

- `idle`: Waiting for permission flow to complete
- `checking`: Show pulsing geofence animation, button disabled
- `success`: Show "In Range" indicator, enable Confirm button
- `failed`: Show error message with retry option

---

# User Journeys

## 2.1 First-Time User Journey

### Goal
A new student needs to register and successfully mark attendance for the first time.

### Step-by-Step

| # | User Action | Screen | System Response | Algorithm/Process |
|---|------------|--------|-----------------|-------------------|
| 1 | Opens the app | Login | Renders login form | — |
| 2 | (No account yet — admin/registrar enrolls them via backend) | — | Account created in `students` table | bcrypt hashes password |
| 3 | Enters Student ID and password | Login | Validates input client-side | — |
| 4 | Taps "Sign In" | Login | POST `/auth/login`. Server verifies password and issues JWT. | bcrypt.compare → JWT.sign |
| 5 | Token stored, redirected | Dashboard | GET `/classes/today` loads classes | — |
| 6 | Sees today's classes | Dashboard | Renders class cards with statuses | — |
| 7 | Taps "Mark Attendance" CTA | MarkAttendance | Bottom-sheet permission modal slides up | Location State Machine: `not_asked` |
| 8 | Taps "While Using the App" | MarkAttendance | Permission saved in context | State → `while_using` |
| 9 | (Location services off) | MarkAttendance | Location Off prompt appears | Flow step → `location_off` |
| 10 | Taps "Turn On Location" | MarkAttendance | Simulated enable (1.5s loader) | `locationEnabled = true` |
| 11 | Sees GPS checking animation | MarkAttendance | Browser `getCurrentPosition()` runs | GPS state → `checking` |
| 12 | Sees "In Range" badge | MarkAttendance | Haversine distance ≤ radius | Haversine algorithm |
| 13 | Taps "Confirm Attendance" | MarkAttendance | POST `/attendance/mark` with coords | Geofence + status classification |
| 14 | Sees success animation | MarkAttendance | Server returns 201 with status | Status = `present` |
| 15 | Auto-redirected | Dashboard | Stats updated | Percentage recalculated |

---

## 2.2 Daily Returning User Journey

### Goal
A student already enrolled wants to quickly mark attendance for an ongoing class.

### Steps

1. **Opens app** → Already logged in (JWT in localStorage, not expired) → Lands directly on Dashboard.
2. **Sees current class highlighted** with "Ongoing" badge.
3. **Taps "Mark Attendance"** → Since permission was previously granted (`while_using`), modal does NOT appear. Skips straight to GPS check.
4. **GPS verifies in ~2 seconds** → Confirm button activates.
5. **Taps Confirm** → Backend marks attendance.
6. **Total time: ~5 seconds** end-to-end.

### Key insight
The permission state persists per session (or always, depending on the user's choice in 1.6).

---

## 2.3 Viewing History

### Goal
Student wants to review past attendance records.

### Steps

| # | User Action | Result |
|---|------------|--------|
| 1 | Taps "History" in bottom nav | Navigates to `/history` |
| 2 | App fetches `GET /attendance/history` | All records returned, sorted by date DESC |
| 3 | Records grouped by date | Client-side grouping using `reduce()` |
| 4 | Sees color-coded badges | Green=present, yellow=late, red=absent |
| 5 | Selects a class from dropdown | Client-side filter applied to records array |
| 6 | Empty state shown if no matches | Friendly "No records" message |

### Grouping Algorithm
```
function groupByDate(records):
  groups ← {}
  FOR each record in records:
    IF groups[record.date] does not exist:
      groups[record.date] ← []
    groups[record.date].push(record)
  RETURN groups
```
Complexity: **O(n)**

---

## 2.4 Viewing Analytics

### Goal
Student wants to understand their overall attendance performance.

### Steps

1. **Taps "Analytics" in bottom nav** → `/analytics`
2. **App fetches `GET /attendance/analytics`** → Server runs aggregation:
   - Count total records
   - Count by status (present/late/absent)
   - Compute `overallPercentage`
3. **Renders circular progress** for overall %
4. **Renders bar chart** for per-class attendance (Recharts)
5. **Renders line chart** for weekly trend (Recharts)
6. **Summary cards** show raw counts

### Circular Progress Algorithm
```
circumference = 2π × radius                          // 351.85 for r=56
strokeDashoffset = circumference − (circumference × percentage / 100)
```
The dashoffset reveals progressively more of the colored stroke. CSS transitions handle smooth animation.

---

## 2.5 Edge Case Journeys

### A) User Denies Location Permission

1. User taps "Don't Allow" in the permission modal.
2. State transitions: `not_asked` → `denied`.
3. UI swaps to a denied screen explaining attendance requires location.
4. User taps "Try Again" → state resets to `not_asked` → modal reappears.

### B) User Is Outside Classroom Range

1. Permission granted, location enabled, GPS coordinates obtained.
2. POST `/attendance/mark` runs Haversine — returns `distance = 200m`, radius = `30m`.
3. Server responds **403** with `{ error, distance: 200, allowedRadius: 30 }`.
4. UI displays: *"You are 200m away. You must be within 30m of the classroom."*
5. Confirm button remains disabled or shows retry option.

### C) Student Marks Late

1. Class started at 09:00, current time is 09:18.
2. Status classification: `minutesLate = 18 > 10` → `status = 'late'`.
3. Attendance recorded with `late` status.
4. UI shows yellow "Late" badge in history.

### D) Duplicate Attempt

1. Student already marked attendance for class today.
2. POST `/attendance/mark` violates `UNIQUE(student_id, class_id, DATE(marked_at))` constraint.
3. Server returns **409** `{ error: "Attendance already marked today" }`.
4. UI shows informative toast: *"You've already marked attendance for this class today."*

### E) GPS Times Out

1. Browser `getCurrentPosition` takes > 10s.
2. State transitions: `checking` → `failed`.
3. UI shows: *"Could not get your location. Make sure GPS is enabled and try again."*
4. User taps "Retry" → state → `checking` again.

---

# 🎯 Algorithm Complexity Summary

| Algorithm | Complexity | Notes |
|-----------|-----------|-------|
| Haversine distance | O(1) | Per check |
| bcrypt hash | O(2^cost) | Intentionally slow |
| bcrypt compare | O(2^cost) | Same as hash |
| JWT sign/verify | O(1) | HMAC operation |
| Status classification | O(1) | Simple time comparison |
| Attendance percentage | O(n) | n = number of records |
| Group history by date | O(n) | Single pass |
| Permission state machine | O(1) | Constant transitions |

---

# 📌 Summary

The GeoAttend app's core innovation is combining **GPS verification (Haversine)** with **proper authentication (bcrypt + JWT)** to ensure attendance is both **physically verified** and **identity-verified**. The user journeys are designed to feel native and seamless, with state machines managing every interactive flow.

