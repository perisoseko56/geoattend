import express from 'express';
import bcrypt from 'bcryptjs';
import { supabase } from '../config/supabase.js';
import jwt from 'jsonwebtoken';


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

export default router;