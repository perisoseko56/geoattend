
# API Reference

Base URL: `http://localhost:4000/api` (local) or `https://your-app.onrender.com/api` (deployed)

All authenticated endpoints require header: `Authorization: Bearer <JWT_TOKEN>`

---

## 🔐 Authentication

### POST `/auth/register`
Create a new student account.

**Request:**
```json
{
  "studentId": "STU-2026-001",
  "name": "Alex Johnson",
  "email": "alex@university.edu",
  "password": "securepass123",
  "department": "Computer Science"
}
```

**Response (201):**
```json
{
  "user": { "id": "uuid", "studentId": "STU-2026-001", "name": "Alex Johnson" }
}
```

---

### POST `/auth/login`
Authenticate and receive a JWT token.

**Request:**
```json
{ "studentId": "STU-2026-001", "password": "securepass123" }
```

**Response (200):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "uuid",
    "studentId": "STU-2026-001",
    "name": "Alex Johnson",
    "email": "alex@university.edu",
    "department": "Computer Science",
    "avatar": null
  }
}
```

**Error (401):** `{ "error": "Invalid credentials" }`

---

## 📚 Classes

### GET `/classes/today` 🔒
Get today's classes for the logged-in student.

**Response (200):**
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
      "start_time": "09:00",
      "end_time": "10:30"
    }
  ]
}
```

---

## ✅ Attendance

### POST `/attendance/mark` 🔒
Mark attendance for a class using GPS coordinates.

**Request:**
```json
{
  "classId": "uuid",
  "latitude": -1.286400,
  "longitude": 36.817210
}
```

**Response (201):**
```json
{
  "attendance": {
    "id": "uuid",
    "student_id": "uuid",
    "class_id": "uuid",
    "marked_at": "2026-05-11T09:05:00Z",
    "status": "present",
    "distance_meters": 5.2
  },
  "message": "Attendance marked as present"
}
```

**Errors:**
- `400` — Missing GPS coordinates
- `403` — Outside classroom geofence: `{ "error": "...", "distance": 150, "allowedRadius": 30 }`
- `409` — Already marked today

---

### GET `/attendance/history` 🔒
Get all attendance records for the logged-in student.

**Response (200):**
```json
{
  "records": [
    {
      "id": "uuid",
      "marked_at": "2026-05-10T09:05:00Z",
      "status": "present",
      "distance_meters": 5.2,
      "classes": { "name": "Mobile Computing", "code": "CS401" }
    }
  ]
}
```

---

### GET `/attendance/analytics` 🔒
Get attendance statistics for the logged-in student.

**Response (200):**
```json
{
  "totalClasses": 40,
  "presentCount": 34,
  "lateCount": 2,
  "absentCount": 4,
  "overallPercentage": 90
}
```
