// Type definitions used by the frontend.
// Mock data is kept ONLY for the simulated-location picker on Mark Attendance.
// Real classes, attendance, and analytics now come from the backend.

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface Class {
  id: string;
  name: string;
  code: string;
  time: string;
  room: string;
  instructor: string;
  status: 'upcoming' | 'ongoing' | 'completed';
  location: Coordinates;
  radiusMeters: number;
}

export interface AttendanceRecord {
  id: string;
  classId: string;
  className: string;
  date: string;
  time: string;
  status: 'present' | 'absent' | 'late';
  distanceMeters?: number;
}

/**
 * Maps a class object from the backend API to the frontend Class shape.
 */
export function mapApiClass(apiClass: any): Class {
  const now = new Date();
  const [startH, startM] = (apiClass.start_time || '00:00').
  split(':').
  map(Number);
  const [endH, endM] = (apiClass.end_time || '00:00').split(':').map(Number);
  const start = new Date();
  start.setHours(startH, startM, 0);
  const end = new Date();
  end.setHours(endH, endM, 0);

  let status: Class['status'] = 'upcoming';
  if (now > end) status = 'completed';else
  if (now >= start && now <= end) status = 'ongoing';

  const fmt = (h: number, m: number) => {
    const period = h >= 12 ? 'PM' : 'AM';
    const hour = h % 12 || 12;
    return `${hour}:${m.toString().padStart(2, '0')} ${period}`;
  };

  return {
    id: apiClass.id,
    code: apiClass.code,
    name: apiClass.name,
    instructor: apiClass.instructor || '',
    room: apiClass.room || '',
    time: `${fmt(startH, startM)} - ${fmt(endH, endM)}`,
    status,
    location: {
      latitude: apiClass.latitude,
      longitude: apiClass.longitude
    },
    radiusMeters: apiClass.radius_meters
  };
}

/**
 * Maps a backend attendance record to the frontend shape.
 */
export function mapApiAttendance(rec: any): AttendanceRecord {
  const date = new Date(rec.marked_at);
  return {
    id: rec.id,
    classId: rec.class_id,
    className: rec.classes?.name || 'Unknown',
    date: date.toISOString().split('T')[0],
    time: date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    }),
    status: rec.status,
    distanceMeters: rec.distance_meters
  };
}

/**
 * Simulated location picker — kept ONLY for testing the geofence flow
 * without needing to physically be at the classroom or use Chrome DevTools.
 */
export interface SimulatedLocation {
  id: string;
  label: string;
  description: string;
  coords: Coordinates;
}

export const simulatedLocations: SimulatedLocation[] = [
{
  id: 'real',
  label: '🛰️ Use my real GPS',
  description: 'Ask the browser for my actual location',
  coords: { latitude: 0, longitude: 0 } // overridden at runtime
},
{
  id: 'inside',
  label: '🟢 At my desk (≈0.5m away)',
  description: 'Inside the classroom (for testing only)',
  coords: { latitude: -1.286389, longitude: 36.8172275 }
},
{
  id: 'hallway',
  label: '🟡 In the hallway (≈15m away)',
  description: 'Down the corridor (for testing only)',
  coords: { latitude: -1.2864025, longitude: 36.817223 }
},
{
  id: 'cafeteria',
  label: '🔴 In the cafeteria (≈150m away)',
  description: 'Different building (for testing only)',
  coords: { latitude: -1.2876, longitude: 36.817223 }
}];