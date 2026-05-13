
# Backend Setup — Step by Step

Build a Node.js + Express + Supabase (PostgreSQL) backend for GeoAttend. All tools are free.

---

## 📋 Prerequisites

Install these on your computer:

- **Node.js v18+** — https://nodejs.org/
- **VS Code** (or any editor) — https://code.visualstudio.com/
- **Git** — https://git-scm.com/
- A **GitHub account** — https://github.com/
- A **Supabase account** (free) — https://supabase.com/

---

## STEP 1: Create the Supabase Database (Free PostgreSQL)

1. Go to https://supabase.com → **Start your project** → Sign in with GitHub.
2. Click **New Project**:
   - Name: `geoattend`
   - Database password: choose a strong password (save it!)
   - Region: pick the closest one
   - Plan: **Free**
3. Wait ~2 minutes for provisioning.
4. Once ready, go to **Project Settings → API**. Copy:
   - `Project URL` (looks like `https://xxxx.supabase.co`)
   - `anon public` key
   - `service_role` key (keep this SECRET — backend only)

### 1.1 Create Database Tables

Go to **SQL Editor** in Supabase and run this script:

```sql
-- Students table
CREATE TABLE students (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  department VARCHAR(100),
  avatar TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Classes table
CREATE TABLE classes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  code VARCHAR(20) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  instructor VARCHAR(100),
  room VARCHAR(100),
  -- Geofence: latitude, longitude, and radius in meters
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  radius_meters INT DEFAULT 30,
  schedule_day VARCHAR(20),       -- e.g., 'Monday'
  start_time TIME,
  end_time TIME,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Enrollments (which student is in which class)
CREATE TABLE enrollments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID REFERENCES students(id) ON DELETE CASCADE,
  class_id UUID REFERENCES classes(id) ON DELETE CASCADE,
  UNIQUE(student_id, class_id)
);

-- Attendance logs
CREATE TABLE attendance (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID REFERENCES students(id) ON DELETE CASCADE,
  class_id UUID REFERENCES classes(id) ON DELETE CASCADE,
  marked_at TIMESTAMP DEFAULT NOW(),
  student_lat DOUBLE PRECISION,
  student_lng DOUBLE PRECISION,
  distance_meters DOUBLE PRECISION,
  status VARCHAR(20) CHECK (status IN ('present', 'late', 'absent')),
  UNIQUE(student_id, class_id, DATE(marked_at))
);

-- Index for faster queries
CREATE INDEX idx_attendance_student ON attendance(student_id);
CREATE INDEX idx_attendance_class ON attendance(class_id);
```

### 1.2 Seed Sample Data

Run this in the SQL editor to add demo classes:

```sql
INSERT INTO classes (code, name, instructor, room, latitude, longitude, radius_meters, schedule_day, start_time, end_time) VALUES
('CS401', 'Mobile Computing', 'Dr. Smith', 'Room 302', -1.286389, 36.817223, 30, 'Monday', '09:00', '10:30'),
('CS305', 'Database Systems', 'Prof. Davis', 'Room 105', -1.286389, 36.817223, 30, 'Monday', '11:00', '12:30'),
('CS310', 'Software Engineering', 'Dr. Wilson', 'Lab 2', -1.286389, 36.817223, 30, 'Monday', '14:00', '15:30');
```

> Replace latitude/longitude with your actual classroom coordinates. Get them from Google Maps: right-click on the location → copy lat/lng.

---

## STEP 2: Create the Backend Project

Open a terminal and run:

```bash
mkdir geoattend-backend
cd geoattend-backend
npm init -y
npm install express cors dotenv @supabase/supabase-js bcryptjs jsonwebtoken
npm install -D nodemon
```

### 2.1 Project Structure

Create these folders/files:

```
geoattend-backend/
├── src/
│   ├── config/
│   │   └── supabase.js
│   ├── middleware/
│   │   └── auth.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── classes.js
│   │   └── attendance.js
│   ├── utils/
│   │   └── geofence.js
│   └── server.js
├── .env
├── .gitignore
└── package.json
```

### 2.2 `.env` File

```env
PORT=4000
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_KEY=your_service_role_key_here
JWT_SECRET=your_random_secret_string_here
FRONTEND_URL=http://localhost:5173
```

### 2.3 `.gitignore`

```
node_modules/
.env
.DS_Store
```

### 2.4 Update `package.json` Scripts

```json
"scripts": {
  "dev": "nodemon src/server.js",
  "start": "node src/server.js"
},
"type": "module"
```

---

## STEP 3: Backend Code

### 3.1 `src/config/supabase.js`

```javascript
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

export const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);
```

### 3.2 `src/utils/geofence.js` — Haversine Distance Formula

```javascript
// Calculates distance between two GPS points in meters
export function getDistanceMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000; // Earth radius in meters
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

### 3.3 `src/middleware/auth.js` — JWT Verification

```javascript
import jwt from 'jsonwebtoken';

export function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token provided' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
}
```

### 3.4 `src/routes/auth.js`

```javascript
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { supabase } from '../config/supabase.js';

const router = express.Router();

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const { studentId, name, email, password, department } = req.body;
  
  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const { data, error } = await supabase
      .from('students')
      .insert([{ student_id: studentId, name, email, password_hash: passwordHash, department }])
      .select()
      .single();
    
    if (error) throw error;
    res.status(201).json({ user: { id: data.id, studentId: data.student_id, name: data.name } });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { studentId, password } = req.body;
  
  try {
    const { data: user, error } = await supabase
      .from('students')
      .select('*')
      .eq('student_id', studentId)
      .single();
    
    if (error || !user) return res.status(401).json({ error: 'Invalid credentials' });
    
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });
    
    const token = jwt.sign({ id: user.id, studentId: user.student_id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    
    res.json({
      token,
      user: {
        id: user.id,
        studentId: user.student_id,
        name: user.name,
        email: user.email,
        department: user.department,
        avatar: user.avatar,
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
```

### 3.5 `src/routes/classes.js`

```javascript
import express from 'express';
import { supabase } from '../config/supabase.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

// GET /api/classes/today — student's classes for today
router.get('/today', authMiddleware, async (req, res) => {
  const dayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  
  try {
    const { data, error } = await supabase
      .from('enrollments')
      .select('class_id, classes(*)')
      .eq('student_id', req.user.id);
    
    if (error) throw error;
    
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

### 3.6 `src/routes/attendance.js` — The GPS Verification Endpoint

```javascript
import express from 'express';
import { supabase } from '../config/supabase.js';
import { authMiddleware } from '../middleware/auth.js';
import { isWithinGeofence } from '../utils/geofence.js';

const router = express.Router();

// POST /api/attendance/mark
router.post('/mark', authMiddleware, async (req, res) => {
  const { classId, latitude, longitude } = req.body;
  
  if (!latitude || !longitude) {
    return res.status(400).json({ error: 'GPS coordinates required' });
  }
  
  try {
    // Get class geofence
    const { data: cls, error: classErr } = await supabase
      .from('classes')
      .select('*')
      .eq('id', classId)
      .single();
    
    if (classErr || !cls) return res.status(404).json({ error: 'Class not found' });
    
    // Check if student is within geofence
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
    
    // Determine status (late if marked more than 10 min after class start)
    const now = new Date();
    const [startH, startM] = cls.start_time.split(':');
    const classStart = new Date();
    classStart.setHours(parseInt(startH), parseInt(startM), 0);
    const minutesLate = (now - classStart) / 60000;
    const status = minutesLate > 10 ? 'late' : 'present';
    
    // Insert attendance record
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
      .select()
      .single();
    
    if (error) {
      if (error.code === '23505') return res.status(409).json({ error: 'Attendance already marked today' });
      throw error;
    }
    
    res.status(201).json({ attendance: data, message: `Attendance marked as ${status}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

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

// GET /api/attendance/analytics
router.get('/analytics', authMiddleware, async (req, res) => {
  try {
    const { data: records } = await supabase
      .from('attendance')
      .select('status, class_id, marked_at, classes(code)')
      .eq('student_id', req.user.id);
    
    const total = records.length;
    const present = records.filter(r => r.status === 'present').length;
    const late = records.filter(r => r.status === 'late').length;
    const absent = records.filter(r => r.status === 'absent').length;
    const overallPercentage = total ? Math.round(((present + late) / total) * 100) : 0;
    
    res.json({ totalClasses: total, presentCount: present, lateCount: late, absentCount: absent, overallPercentage });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
```

### 3.7 `src/server.js`

```javascript
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import classesRoutes from './routes/classes.js';
import attendanceRoutes from './routes/attendance.js';

dotenv.config();
const app = express();

app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));
app.use(express.json());

app.get('/', (req, res) => res.json({ status: 'GeoAttend API is running' }));
app.use('/api/auth', authRoutes);
app.use('/api/classes', classesRoutes);
app.use('/api/attendance', attendanceRoutes);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`✅ Server running on http://localhost:${PORT}`));
```

---

## STEP 4: Test Locally

```bash
npm run dev
```

You should see: `✅ Server running on http://localhost:4000`

Test the auth endpoint with curl or Postman:

```bash
# Register a test user
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"studentId":"STU001","name":"Alex","email":"alex@test.com","password":"pass123","department":"CS"}'

# Login
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"studentId":"STU001","password":"pass123"}'
```

You should receive a JWT token in the response.

---

✅ **Backend is complete!** Next: read [FRONTEND_INTEGRATION.md](./FRONTEND_INTEGRATION.md) to connect the React app.
