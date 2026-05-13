


# Testing Guide — From Backend to Full Integration

A step-by-step walkthrough for testing your backend with Postman, then verifying the full frontend ↔ backend ↔ database integration.

> **Prerequisite:** You've completed all of `BACKEND_SETUP.md` (Steps 1-3). You should have a `geoattend-backend/` folder with all files, an `.env` filled in, and Supabase tables created.

---

## 🧪 PART 1: Run the Backend Locally

### Step 1: Open a terminal in the backend folder

```bash
cd path/to/geoattend-backend
```

> Tip in VS Code: right-click the `geoattend-backend` folder → **"Open in Integrated Terminal"**.

### Step 2: Make sure dependencies are installed

```bash
npm install
```
You should see a `node_modules/` folder appear.

### Step 3: Start the dev server

```bash
npm run dev
```

You should see this in the terminal:

```
[nodemon] starting `node src/server.js`
✅ Server running on http://localhost:4000
```

✅ **The backend is now running.** Leave this terminal open — closing it stops the server.

### Step 4: Quick browser sanity check

Open your browser and visit: **http://localhost:4000**

You should see:
```json
{"status":"GeoAttend API is running"}
```

If you see this, your server is alive. 🎉

---

## 🛠 PART 2: Install & Set Up Postman

### Step 1: Download Postman

Go to https://www.postman.com/downloads/ and install the free desktop app. (You can also use the web version, but desktop is easier for localhost testing.)

### Step 2: Create a Workspace

1. Open Postman → Click **Workspaces** → **Create Workspace**
2. Name: `GeoAttend`
3. Type: Personal
4. Click **Create**

### Step 3: Create a Collection

A *collection* groups related requests.

1. Click **+ New Collection** on the left sidebar
2. Name: `GeoAttend API`

### Step 4: Add an Environment Variable

This lets you reuse the base URL and token across requests.

1. Click the **eye icon** (top right) → **Add** environment
2. Name: `Local`
3. Add these variables:
   | Variable | Initial Value | Current Value |
   |----------|--------------|---------------|
   | `baseUrl` | `http://localhost:4000/api` | `http://localhost:4000/api` |
   | `token` | (leave blank) | (leave blank) |
4. Click **Save**
5. Activate the environment: top-right dropdown → select **Local**

---

## 📨 PART 3: Test Each Endpoint in Postman

### Test 1: Register a Student

1. In Postman, click **+** to open a new request tab.
2. Set method to **POST**
3. URL: `{{baseUrl}}/auth/register`
4. Go to **Body** tab → select **raw** → change dropdown from "Text" to **JSON**
5. Paste:
```json
{
  "studentId": "STU001",
  "name": "Alex Johnson",
  "email": "alex@test.com",
  "password": "pass123",
  "department": "Computer Science"
}
```
6. Click **Send**

**Expected response (201):**
```json
{
  "user": {
    "id": "some-uuid-here",
    "studentId": "STU001",
    "name": "Alex Johnson"
  }
}
```

✅ Save this request to your collection: click **Save** → choose `GeoAttend API` → name it `Register`.

**Verify in Supabase:**
- Go to Supabase dashboard → **Table Editor** → `students` table
- You should see Alex Johnson's row with a hashed password (long string of random characters).

---

### Test 2: Login

1. New request tab → **POST** `{{baseUrl}}/auth/login`
2. Body → raw → JSON:
```json
{
  "studentId": "STU001",
  "password": "pass123"
}
```
3. Click **Send**

**Expected response (200):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...long.string.here",
  "user": {
    "id": "uuid",
    "studentId": "STU001",
    "name": "Alex Johnson",
    "email": "alex@test.com",
    "department": "Computer Science",
    "avatar": null
  }
}
```

### Step 2a: Copy the token automatically into your environment

Add a **test script** so Postman saves the token for you. Click the **Scripts → Post-response** tab in the request and paste:

```javascript
const response = pm.response.json();
if (response.token) {
  pm.environment.set("token", response.token);
  console.log("Token saved!");
}
```

Click **Send** again — the `token` environment variable is now populated. Save this request as `Login`.

---

### Test 3: Enroll the Student in a Class (Supabase manual step)

Since there's no enrollment endpoint yet, do this once in Supabase:

1. First, grab your **student UUID** from the `students` table (the `id` column of Alex's row).
2. Grab a **class UUID** from the `classes` table (e.g., CS401).
3. Go to **Table Editor → enrollments → Insert row**:
   - `student_id`: paste student UUID
   - `class_id`: paste class UUID
   - Save.

Now Alex is enrolled in CS401.

> ⚠️ **Important for the next test:** Open the `classes` table and change CS401's `schedule_day` to **today's day** (e.g., if today is Tuesday, set it to `'Tuesday'`). Otherwise `/classes/today` returns an empty array.

---

### Test 4: Get Today's Classes (Protected Route)

1. New request → **GET** `{{baseUrl}}/classes/today`
2. Go to **Headers** tab. Add:
   - Key: `Authorization`
   - Value: `Bearer {{token}}`
3. Click **Send**

**Expected response (200):**
```json
{
  "classes": [
    {
      "id": "uuid",
      "code": "CS401",
      "name": "Mobile Computing",
      "instructor": "Dr. Smith",
      "room": "Room 302",
      "latitude": -1.286389,
      "longitude": 36.817223,
      "radius_meters": 30,
      "schedule_day": "Tuesday",
      "start_time": "09:00:00",
      "end_time": "10:30:00"
    }
  ]
}
```

**Common error:** `{"error": "No token provided"}` → you forgot the Authorization header.

Save as `Get Today's Classes`.

---

### Test 5: Mark Attendance — Within Range (Success)

1. New request → **POST** `{{baseUrl}}/attendance/mark`
2. Headers: `Authorization: Bearer {{token}}`
3. Body → raw → JSON. Use coordinates **very close** to the class location:
```json
{
  "classId": "PASTE_CS401_UUID_HERE",
  "latitude": -1.286389,
  "longitude": 36.817223
}
```
4. Click **Send**

**Expected response (201):**
```json
{
  "attendance": {
    "id": "uuid",
    "student_id": "uuid",
    "class_id": "uuid",
    "marked_at": "2026-05-12T...",
    "status": "present",
    "distance_meters": 0
  },
  "message": "Attendance marked as present"
}
```

**Verify in Supabase:** Open the `attendance` table → there should be a new row.

Save as `Mark Attendance (Success)`.

---

### Test 6: Mark Attendance — Out of Range (Should Fail)

Duplicate the previous request. Change coordinates to somewhere far away:
```json
{
  "classId": "PASTE_CS401_UUID_HERE",
  "latitude": -1.300000,
  "longitude": 36.900000
}
```

**Expected response (403):**
```json
{
  "error": "You are not within classroom range",
  "distance": 9043,
  "allowedRadius": 30
}
```

✅ This proves the geofence is working.

> **Note:** You'll first need to delete the previous attendance row in Supabase (the unique constraint blocks duplicates on the same day). Or test from a different student account.

Save as `Mark Attendance (Out of Range)`.

---

### Test 7: Get Attendance History

1. New request → **GET** `{{baseUrl}}/attendance/history`
2. Headers: `Authorization: Bearer {{token}}`
3. Click **Send**

**Expected (200):**
```json
{
  "records": [
    {
      "id": "uuid",
      "marked_at": "2026-05-12T...",
      "status": "present",
      "distance_meters": 0,
      "classes": { "name": "Mobile Computing", "code": "CS401" }
    }
  ]
}
```

Save as `Get History`.

---

### Test 8: Get Analytics

1. New request → **GET** `{{baseUrl}}/attendance/analytics`
2. Headers: `Authorization: Bearer {{token}}`
3. Click **Send**

**Expected (200):**
```json
{
  "totalClasses": 1,
  "presentCount": 1,
  "lateCount": 0,
  "absentCount": 0,
  "overallPercentage": 100
}
```

Save as `Get Analytics`.

---

## ✅ Backend Testing Checklist

Before moving on, confirm:

- [ ] Register returns 201 and Supabase shows the student row
- [ ] Login returns a JWT token
- [ ] Postman environment auto-saves the token
- [ ] `/classes/today` returns enrolled classes for today
- [ ] Mark attendance with close coords → 201 + new row in Supabase
- [ ] Mark attendance with far coords → 403 with distance info
- [ ] History returns the records
- [ ] Analytics returns correct counts

If all 8 pass → **your backend is fully working.** 🎉

---

## 🔗 PART 4: Full Frontend Integration Test

Now connect the React frontend to the live backend.

### Step 1: Make sure backend is still running

In one terminal:
```bash
cd geoattend-backend
npm run dev
```
Leave it running at `http://localhost:4000`.

### Step 2: Apply frontend changes from FRONTEND_INTEGRATION.md

Follow that doc to:
- Create `lib/api.ts`
- Add `.env` with `VITE_API_URL=http://localhost:4000/api`
- Update `AuthContext` to call the real API
- Update `Dashboard`, `MarkAttendance`, `History`, `Analytics` to fetch real data

### Step 3: Start the frontend

In a **second** terminal (keep the backend running in the first):
```bash
cd path/to/geoattend-frontend
npm install
npm run dev
```

You should see:
```
VITE v5.x ready in 500 ms
➜  Local:   http://localhost:5173/
```

### Step 4: Open the app

Visit **http://localhost:5173** in your browser.

### Step 5: End-to-End Integration Test

Do this flow and check off each step:

| # | Action | Expected Result | Where to Verify |
|---|--------|-----------------|-----------------|
| 1 | Open `http://localhost:5173` | Login screen appears | Browser |
| 2 | Enter `STU001` / `pass123` → Sign In | Redirected to Dashboard | Browser |
| 3 | Open browser DevTools → **Network** tab. Click Sign In again. | See `POST /auth/login` returns 200 with token | DevTools Network |
| 4 | Open DevTools → **Application** → **Local Storage** | See `geoattend_token` key with the JWT value | DevTools |
| 5 | Dashboard loads | See your real classes (from `/classes/today`) | Browser + Network tab |
| 6 | Click **Mark Attendance** | Permission modal appears | Browser |
| 7 | Allow "While Using" | Browser prompts for **real** location access | Browser native prompt |
| 8 | Allow → see GPS check animation | `POST /attendance/mark` fires in Network tab | DevTools |
| 9 | If you're far from classroom coords → see "out of range" error | Backend returns 403 | DevTools Network |
| 10 | (For testing) → Update classroom lat/lng in Supabase to YOUR current GPS coords → retry | Success message + redirect | App + Supabase |
| 11 | Open Supabase → `attendance` table | New row exists with your distance | Supabase Dashboard |
| 12 | Go to **History** tab in app | See the new attendance record | Browser |
| 13 | Go to **Analytics** tab | Stats reflect the new record | Browser |
| 14 | Log out → log back in | Session restored | Browser |

---

## 🔥 Quick Troubleshooting

| Problem | Cause | Fix |
|---------|-------|-----|
| `CORS error` in browser console | Backend's `FRONTEND_URL` env var doesn't match | Set `FRONTEND_URL=http://localhost:5173` in backend `.env`, restart server |
| `Failed to fetch` | Backend not running | Start `npm run dev` in backend folder |
| `401 Unauthorized` on protected routes | Token missing or expired | Log in again to get a fresh token |
| `403 You are not within classroom range` always | Your real GPS is far from the seeded lat/lng | Update class coords in Supabase to your real location, OR use Chrome DevTools location override (Sensors tab) |
| Empty `/classes/today` response | `schedule_day` in DB doesn't match today | Update in Supabase |
| Postman "Could not get response" | Server crashed | Check the backend terminal for errors |

---

## 🎓 How to Fake Your Location in Chrome for Testing

If your real GPS isn't near the seeded coords, override your browser location:

1. Open DevTools (F12)
2. Press `Ctrl/Cmd + Shift + P` → type `Sensors` → **Show Sensors**
3. Under **Location**, pick a custom location and enter:
   - Latitude: `-1.286389`
   - Longitude: `36.817223`
4. Reload the page and try Mark Attendance again

The browser will report these fake coordinates to your app.

---

## 🚀 What's Next?

Once everything works locally, move on to **`DEPLOYMENT.md`** to push it live with free hosting (Render + Vercel).

