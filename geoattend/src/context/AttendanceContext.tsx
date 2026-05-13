import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
  createContext,
  useContext } from
'react';
import { api } from '../lib/api';
import { AttendanceRecord, mapApiAttendance } from '../data/mockData';
import { useAuth } from './AuthContext';
interface AttendanceStats {
  totalClasses: number;
  presentCount: number;
  lateCount: number;
  absentCount: number;
  overallPercentage: number;
  attendedToday: number;
  classAttendance: {
    name: string;
    rate: number;
  }[];
  weeklyTrend: {
    day: string;
    rate: number;
  }[];
  streak: number;
}
interface MarkResult {
  success: boolean;
  distance?: number;
  status?: string;
  error?: string;
  allowedRadius?: number;
}
interface AttendanceContextType {
  records: AttendanceRecord[];
  stats: AttendanceStats;
  isLoading: boolean;
  refetch: () => Promise<void>;
  markAttendance: (
  classId: string,
  latitude: number,
  longitude: number)
  => Promise<MarkResult>;
  hasMarkedToday: (classId: string) => boolean;
}
const AttendanceContext = createContext<AttendanceContextType | undefined>(
  undefined
);
function todayISO(): string {
  return new Date().toISOString().split('T')[0];
}
const EMPTY_STATS: AttendanceStats = {
  totalClasses: 0,
  presentCount: 0,
  lateCount: 0,
  absentCount: 0,
  overallPercentage: 0,
  attendedToday: 0,
  classAttendance: [],
  weeklyTrend: [
  {
    day: '—',
    rate: 0
  }],

  streak: 0
};
export function AttendanceProvider({ children }: {children: ReactNode;}) {
  const { isAuthenticated } = useAuth();
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const refetch = useCallback(async () => {
    if (!isAuthenticated) return;
    setIsLoading(true);
    try {
      const data = await api.getHistory();
      const mapped = (data.records || []).map(mapApiAttendance);
      setRecords(mapped);
    } catch (err) {
      console.error('Failed to fetch attendance:', err);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);
  // Load records whenever the user logs in
  useEffect(() => {
    if (isAuthenticated) {
      refetch();
    } else {
      setRecords([]);
    }
  }, [isAuthenticated, refetch]);
  const markAttendance = async (
  classId: string,
  latitude: number,
  longitude: number)
  : Promise<MarkResult> => {
    try {
      const data = await api.markAttendance(classId, latitude, longitude);
      // Refresh history to pick up the new record + updated stats
      await refetch();
      return {
        success: true,
        distance: data.attendance?.distance_meters,
        status: data.attendance?.status
      };
    } catch (err: any) {
      return {
        success: false,
        error: err.message,
        distance: err.data?.distance,
        allowedRadius: err.data?.allowedRadius
      };
    }
  };
  const hasMarkedToday = (classId: string): boolean => {
    const today = todayISO();
    return records.some(
      (r) => r.classId === classId && r.date === today && r.status !== 'absent'
    );
  };
  const stats: AttendanceStats = useMemo(() => {
    if (!records.length) return EMPTY_STATS;
    const totalClasses = records.length;
    const presentCount = records.filter((r) => r.status === 'present').length;
    const lateCount = records.filter((r) => r.status === 'late').length;
    const absentCount = records.filter((r) => r.status === 'absent').length;
    const overallPercentage = Math.round(
      (presentCount + lateCount) / totalClasses * 100
    );
    const today = todayISO();
    const attendedToday = records.filter(
      (r) => r.date === today && r.status !== 'absent'
    ).length;
    // Per-class breakdown (group by className)
    const byClass: Record<
      string,
      {
        attended: number;
        total: number;
        code: string;
      }> =
    {};
    records.forEach((r) => {
      const key = r.className;
      if (!byClass[key])
      byClass[key] = {
        attended: 0,
        total: 0,
        code: key.slice(0, 5)
      };
      byClass[key].total++;
      if (r.status !== 'absent') byClass[key].attended++;
    });
    const classAttendance = Object.entries(byClass).map(([name, v]) => ({
      name: name.length > 8 ? name.slice(0, 8) : name,
      rate: Math.round(v.attended / v.total * 100)
    }));
    // Recent trend: last 5 records
    const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const last5 = records.
    slice(0, 5).
    map((r) => {
      const d = new Date(r.date);
      return {
        day: dayLabels[d.getDay()],
        rate: r.status === 'absent' ? 0 : r.status === 'late' ? 70 : 100
      };
    }).
    reverse();
    let streak = 0;
    for (const r of records) {
      if (r.status === 'absent') break;
      streak++;
    }
    return {
      totalClasses,
      presentCount,
      lateCount,
      absentCount,
      overallPercentage,
      attendedToday,
      classAttendance,
      weeklyTrend: last5.length ?
      last5 :
      [
      {
        day: '—',
        rate: 0
      }],

      streak
    };
  }, [records]);
  return (
    <AttendanceContext.Provider
      value={{
        records,
        stats,
        isLoading,
        refetch,
        markAttendance,
        hasMarkedToday
      }}>
      
      {children}
    </AttendanceContext.Provider>);

}
export function useAttendance() {
  const context = useContext(AttendanceContext);
  if (context === undefined) {
    throw new Error('useAttendance must be used within an AttendanceProvider');
  }
  return context;
}