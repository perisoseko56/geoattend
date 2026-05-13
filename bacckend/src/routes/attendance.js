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
