



# API Setup Guide — Build Your Endpoints Step by Step

A focused, beginner-friendly walkthrough for building each API endpoint **one at a time**, testing it works, then moving to the next. By the end you'll have a fully working REST API.

> **Prerequisite:** Steps 1 & 2 of `BACKEND_SETUP.md` done. You should have:
> - Supabase project created with tables
> - `geoattend-backend/` folder with `package.json` and dependencies installed
> - `.env` file filled in with Supabase keys
> - `package.json` has `"type": "module"` and scripts for `dev`/`start`

If those aren't done, go back to `BACKEND_SETUP.md` first.

---

## 🎯 What You're Building

A REST API is just a Node.js server that listens for HTTP requests and responds with JSON. Your app will have **7 endpoints**:

| # | Endpoint | What it does |
|---|----------|--------------|
| 1 | `GET /` | Health check — confirms server is running |
| 2 | `POST /api/auth/register` | Create a student account |
| 3 | `POST /api/auth/login` | Log in, get a JWT token |
| 4 | `GET /api/classes/today` | List today's classes |
| 5 | `POST /api/attendance/mark` | Mark attendance with GPS check |
| 6 | `GET /api/attendance/history` | Get past attendance records |
| 7 | `GET /api/attendance/analytics` | Get attendance stats |

We'll build them **in this order**, testing each one before moving to the next.

---

## 🗂 Step 0: Confirm Your Folder Structure

Before writing endpoint code, make sure your backend folder looks like this:

```
geoattend-backend/
├── src/
│   ├── config/
│   ├── middleware/
│   ├── routes/
│   ├── utils/
│   └── server.js
├── .env
├── .gitignore
└── package.json
```

If any folder is missing, create it now (empty folders are fine — we'll add files as we go).

---

## STEP 1: The Bare-Bones Server (Health Check)

We'll start with the absolute minimum and grow from there.

### 1.1 Create `src/server.js`

```javascript
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();
const app = express();

app.use(cors());
app.use(express.json());

// Health check
app.get('/', (req, res) => {
  res.json({ status: 'GeoAttend API is running' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`✅ Server running on http://localhost:${PORT}`));
```

### 1.2 Run It

In your terminal (inside `geoattend-backend/`):

```bash
npm run dev
```

You should see:
```
✅ Server running on http://localhost:4000
```

### 1.3 Test It

Visit **http://localhost:4000** in your browser. You should see:
```json
{"status":"GeoAttend API is running"}
```

✅ **Endpoint 1 works.** Keep this terminal open and running — `nodemon` will auto-reload as you save changes.

---

## STEP 2: Supabase Connection Helper

Before we add routes that touch the database, we need a shared Supabase client.

### 2.1 Create `src/config/supabase.js`

```javascript
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

export const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);
```

This file does **not** add any new endpoint — it just gives every route a way to talk to Supabase.

**How to verify:** save the file. The server should auto-reload in the terminal with no errors. If you see errors like `Cannot find module '@supabase/supabase-js'`, run `npm install @supabase/supabase-js`.

---

## STEP 3: Register Endpoint

### 3.1 Create `src/routes/auth.js`

```javascript
import express from 'express';
import bcrypt from 'bcryptjs';
import { supabase } from '../config/supabase.js';

const router = express.Router();

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const { studentId, name, email, password, department } = req.body;

  // Basic validation
  if (!studentId || !name || !email || !password) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    // Hash the password before storing (NEVER store plain passwords!)
    const passwordHash = await bcrypt.hash(password, 10);

    const { data, error } = await supabase
      .from('students')
      .insert([{
        student_id: studentId,
        name,
        email,
        password_hash: passwordHash,
        department,
      }])
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({
      user: { id: data.id, studentId: data.student_id, name: data.name },
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
```

### 3.2 Wire it Up in `server.js`

Add the import and `app.use` line:

```javascript
import authRoutes from './routes/auth.js';

// ... after app.use(express.json()) ...
app.use('/api/auth', authRoutes);
```

Now any request starting with `/api/auth/...` will be handled by `auth.js`.

### 3.3 Test in Postman

Open Postman → **POST** `http://localhost:4000/api/auth/register`

Body → raw → JSON:
```json
{
  "studentId": "STU001",
  "name": "Alex Johnson",
  "email": "alex@test.com",
  "password": "pass123",
  "department": "Computer Science"
}
```

Click **Send** → should return `201` with the new user.

**Verify in Supabase:** Table Editor → `students` → see Alex's row with a hashed password.

✅ **Endpoint 2 works.** Move on.

---

## STEP 4: Login Endpoint

### 4.1 Add to `src/routes/auth.js`

Below the register route, add:

```javascript
import jwt from 'jsonwebtoken';

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { studentId, password } = req.body;

  if (!studentId || !password) {
    return res.status(400).json({ error: 'Student ID and password required' });
  }

  try {
    // Find the student
    const { data: user, error } = await supabase
      .from('students')
      .select('*')
      .eq('student_id', studentId)
      .single();

    if (error || !user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Verify password by comparing the input to the stored hash
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Issue a JWT token valid for 7 days
    const token = jwt.sign(
      { id: user.id, studentId: user.student_id },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        studentId: user.student_id,
        name: user.name,
        email: user.email,
        department: user.department,
        avatar: user.avatar,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
```

### 4.2 Test in Postman

**POST** `http://localhost:4000/api/auth/login`

Body:
```json
{ "studentId": "STU001", "password": "pass123" }
```

✅ Should return a `token` (long string) and the user object.

**Copy the token** — you'll need it for protected routes. (Or use the auto-save script from `TESTING_GUIDE.md`.)

---

## STEP 5: Auth Middleware (Protect Future Routes)

Some endpoints should only work for logged-in users. We need a "doorman" that checks the JWT before letting requests through.

### 5.1 Create `src/middleware/auth.js`

```javascript
import jwt from 'jsonwebtoken';

export function authMiddleware(req, res, next) {
  // Token comes in as: "Authorization: Bearer <token>"
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // Attach user info to the request
    next(); // Continue to the actual route handler
  } catch (err) {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}
```

**No new endpoint added** — this just gives us a reusable guard we can attach to any route.

---

## STEP 6: Get Today's Classes Endpoint

### 6.1 Create `src/routes/classes.js`

```javascript
import express from 'express';
import { supabase } from '../config/supabase.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

// GET /api/classes/today (protected)
router.get('/today', authMiddleware, async (req, res) => {
  // What day of the week is it?
  const dayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });

  try {
    // Get all classes the logged-in student is enrolled in
    const { data, error } = await supabase
      .from('enrollments')
      .select('class_id, classes(*)')
      .eq('student_id', req.user.id);

    if (error) throw error;

    // Filter to only today's scheduled classes
    const classes = data
      .map((e) => e.classes)
      .filter((c) => c.schedule_day === dayName);

    res.json({ classes });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
```

### 6.2 Wire it Up in `server.js`

```javascript
import classesRoutes from './routes/classes.js';
app.use('/api/classes', classesRoutes);
```

### 6.3 Before Testing — Set Up Test Data

This endpoint only returns classes the student is enrolled in **for today**. In Supabase:

1. **Table Editor → classes**: change one class's `schedule_day` to today (e.g., `'Tuesday'`).
2. **Table Editor → enrollments → Insert row**:
   - `student_id` = the UUID of Alex (copy from `students` table)
   - `class_id` = the UUID of that class (copy from `classes` table)

### 6.4 Test in Postman

**GET** `http://localhost:4000/api/classes/today`

In the **Headers** tab, add:
- Key: `Authorization`
- Value: `Bearer YOUR_TOKEN_FROM_STEP_4`

Click **Send** → should return `{ "classes": [ { ... } ] }`.

> **Common error:** `"No token provided"` → you forgot the Authorization header.

✅ **Endpoint 4 works.**

---

## STEP 7: Geofence Utility (For Attendance)

Before writing the attendance endpoint, create the distance helper.

### 7.1 Create `src/utils/geofence.js`

```javascript
// Haversine formula — distance between two GPS points in meters
export function getDistanceMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000; // Earth's radius in meters
  const toRad = (deg) => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function isWithinGeofence(studentLat, studentLng, classLat, classLng, radiusMeters) {
  const distance = getDistanceMeters(studentLat, studentLng, classLat, classLng);
  return { withinRange: distance <= radiusMeters, distance };
}
```

No endpoint here — just a helper function the attendance route will use.

---

## STEP 8: Mark Attendance Endpoint

This is the heart of the app.

### 8.1 Create `src/routes/attendance.js`

```javascript
import express from 'express';
import { supabase } from '../config/supabase.js';
import { authMiddleware } from '../middleware/auth.js';
import { isWithinGeofence } from '../utils/geofence.js';

const router = express.Router();

// POST /api/attendance/mark
router.post('/mark', authMiddleware, async (req, res) => {
  const { classId, latitude, longitude } = req.body;

  if (!classId || latitude == null || longitude == null) {
    return res.status(400).json({ error: 'classId, latitude, longitude required' });
  }

  try {
    // 1. Look up the class to get its geofence
    const { data: cls, error: classErr } = await supabase
      .from('classes').select('*').eq('id', classId).single();

    if (classErr || !cls) return res.status(404).json({ error: 'Class not found' });

    // 2. Run geofence check
    const { withinRange, distance } = isWithinGeofence(
      latitude, longitude,
      cls.latitude, cls.longitude,
      cls.radius_meters
    );

    if (!withinRange) {
      return res.status(403).json({
        error: 'You are not within classroom range',
        distance: Math.round(distance),
        allowedRadius: cls.radius_meters,
      });
    }

    // 3. Determine status (late if > 10 min after class start)
    const now = new Date();
    const [startH, startM] = cls.start_time.split(':');
    const classStart = new Date();
    classStart.setHours(parseInt(startH), parseInt(startM), 0);
    const minutesLate = (now - classStart) / 60000;
    const status = minutesLate > 10 ? 'late' : 'present';

    // 4. Save the attendance record
    const { data, error } = await supabase
      .from('attendance')
      .insert([{
        student_id: req.user.id,
        class_id: classId,
        student_lat: latitude,
        student_lng: longitude,
        distance_meters: distance,
        status,
      }])
      .select().single();

    if (error) {
      if (error.code === '23505') {
        return res.status(409).json({ error: 'Attendance already marked today' });
      }
      throw error;
    }

    res.status(201).json({ attendance: data, message: `Attendance marked as ${status}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
```

### 8.2 Wire it Up in `server.js`

```javascript
import attendanceRoutes from './routes/attendance.js';
app.use('/api/attendance', attendanceRoutes);
```

### 8.3 Test in Postman

**POST** `http://localhost:4000/api/attendance/mark`

Headers: `Authorization: Bearer YOUR_TOKEN`

Body — **within range** (use the exact class coordinates):
```json
{
  "classId": "PASTE_CLASS_UUID_HERE",
  "latitude": -1.286389,
  "longitude": 36.817223
}
```
→ Should return `201` with status `present`.

Body — **out of range**:
```json
{
  "classId": "PASTE_CLASS_UUID_HERE",
  "latitude": -1.300000,
  "longitude": 36.900000
}
```
→ Should return `403` with the distance.

✅ **Endpoint 5 works.** Geofencing is alive.

---

## STEP 9: History Endpoint

### 9.1 Add to `src/routes/attendance.js`

Add below the `/mark` route:

```javascript
// GET /api/attendance/history
router.get('/history', authMiddleware, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('attendance')
      .select('*, classes(name, code)')
      .eq('student_id', req.user.id)
      .order('marked_at', { ascending: false });

    if (error) throw error;
    res.json({ records: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
```

### 9.2 Test in Postman

**GET** `http://localhost:4000/api/attendance/history` with `Authorization: Bearer YOUR_TOKEN`

✅ Returns the records you just created.

---

## STEP 10: Analytics Endpoint

### 10.1 Add to `src/routes/attendance.js`

```javascript
// GET /api/attendance/analytics
router.get('/analytics', authMiddleware, async (req, res) => {
  try {
    const { data: records } = await supabase
      .from('attendance')
      .select('status')
      .eq('student_id', req.user.id);

    const total = records.length;
    const present = records.filter(r => r.status === 'present').length;
    const late = records.filter(r => r.status === 'late').length;
    const absent = records.filter(r => r.status === 'absent').length;
    const overallPercentage = total
      ? Math.round(((present + late) / total) * 100)
      : 0;

    res.json({
      totalClasses: total,
      presentCount: present,
      lateCount: late,
      absentCount: absent,
      overallPercentage,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
```

### 10.2 Test in Postman

**GET** `http://localhost:4000/api/attendance/analytics` with the token.

✅ Returns the stats.

---

## ✅ Final `server.js` Check

Your `server.js` should now look like this:

```javascript
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import classesRoutes from './routes/classes.js';
import attendanceRoutes from './routes/attendance.js';

dotenv.config();
const app = express();

app.use(cors({ origin: process.env.FRONTEND_URL || '*', credentials: true }));
app.use(express.json());

app.get('/', (req, res) => res.json({ status: 'GeoAttend API is running' }));
app.use('/api/auth', authRoutes);
app.use('/api/classes', classesRoutes);
app.use('/api/attendance', attendanceRoutes);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`✅ Server running on http://localhost:${PORT}`));
```

---

## 🎉 What You Have Now

All 7 endpoints built and individually tested. Your API:

- Registers users with hashed passwords
- Logs them in and issues JWTs
- Protects routes with middleware
- Returns today's classes per student
- Verifies GPS location with Haversine before marking attendance
- Returns attendance history and analytics

---

## 🧠 Mental Model — How Each Request Flows

```
Client (Postman/Frontend)
    │
    │  HTTP request (with optional JWT)
    ▼
server.js
    │  Match URL prefix (/api/auth, /api/classes, ...)
    ▼
routes/<file>.js
    │  Match HTTP method + path
    │  Run authMiddleware if protected
    ▼
Route handler
    │  Validate body
    │  Call Supabase
    │  Run business logic (geofence, etc.)
    ▼
JSON response back to client
```

---

## ➡️ Next Step

Go to **`TESTING_GUIDE.md`** for the comprehensive end-to-end test workflow, including the Postman auto-save token trick and the full frontend integration verification checklist.

Then **`FRONTEND_INTEGRATION.md`** to connect the React app to your new API.



