
# Frontend Integration Guide

How to replace the mock data in this React app with real API calls to your backend.

---

## STEP 1: Create an API Client

Create a new file `lib/api.ts` in your frontend:

```typescript
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

function getToken() {
  return localStorage.getItem('geoattend_token');
}

async function request(endpoint: string, options: RequestInit = {}) {
  const token = getToken();
  const res = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

export const api = {
  // Auth
  login: (studentId: string, password: string) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify({ studentId, password }) }),
  
  register: (payload: any) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  
  // Classes
  getTodayClasses: () => request('/classes/today'),
  
  // Attendance
  markAttendance: (classId: string, latitude: number, longitude: number) =>
    request('/attendance/mark', {
      method: 'POST',
      body: JSON.stringify({ classId, latitude, longitude }),
    }),
  
  getHistory: () => request('/attendance/history'),
  getAnalytics: () => request('/attendance/analytics'),
};
```

---

## STEP 2: Add Environment Variable

Create `.env` in the frontend root:

```env
VITE_API_URL=http://localhost:4000/api
```

---

## STEP 3: Update `AuthContext.tsx`

Replace the mock login with a real API call:

```typescript
import { api } from '../lib/api';

const login = async (id: string, pass: string) => {
  const { token, user } = await api.login(id, pass);
  localStorage.setItem('geoattend_token', token);
  setUser(user);
};

const logout = () => {
  localStorage.removeItem('geoattend_token');
  setUser(null);
};
```

Also, restore the session on page reload by checking for an existing token:

```typescript
useEffect(() => {
  const token = localStorage.getItem('geoattend_token');
  if (token) {
    // Optionally decode the JWT or call a /me endpoint to restore user
    // For now, parse from localStorage if you stored user there too
  }
}, []);
```

---

## STEP 4: Update `Dashboard.tsx` to Fetch Real Classes

```typescript
const [classes, setClasses] = useState([]);

useEffect(() => {
  api.getTodayClasses()
    .then(data => setClasses(data.classes))
    .catch(err => console.error(err));
}, []);
```

---

## STEP 5: Update `MarkAttendance.tsx` to Use Real GPS

Replace the simulated GPS with the browser's Geolocation API:

```typescript
const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
const [error, setError] = useState('');

useEffect(() => {
  if (flowStep !== 'ready') return;
  
  setGpsStatus('checking');
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      setGpsStatus('success');
    },
    (err) => {
      setError('Could not get your location: ' + err.message);
      setGpsStatus('failed');
    },
    { enableHighAccuracy: true, timeout: 10000 }
  );
}, [flowStep]);

const handleMarkAttendance = async () => {
  if (!coords || !currentClass) return;
  setIsMarking(true);
  try {
    await api.markAttendance(currentClass.id, coords.lat, coords.lng);
    setIsSuccess(true);
    setTimeout(() => navigate('/dashboard'), 2000);
  } catch (err: any) {
    setError(err.message);
  } finally {
    setIsMarking(false);
  }
};
```

---

## STEP 6: Update `History.tsx` and `Analytics.tsx`

```typescript
// History
useEffect(() => {
  api.getHistory().then(data => setRecords(data.records));
}, []);

// Analytics
useEffect(() => {
  api.getAnalytics().then(setStats);
}, []);
```

---

## ✅ Testing the Integration

1. Start the backend: `cd geoattend-backend && npm run dev`
2. Start the frontend: `npm run dev` (in this project)
3. Register a new user via Postman or the UI
4. Login through the app
5. Mark attendance — your browser will prompt for real location access
6. Check Supabase dashboard → **Table Editor → attendance** to see records being created

Next: read [DEPLOYMENT.md](./DEPLOYMENT.md) to push it live.
