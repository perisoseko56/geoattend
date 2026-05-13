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