import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

const toPublic = (a) => ({ id: a._id, name: a.name, email: a.email, lastLogin: a.lastLogin });

// POST /api/auth/login
export async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });

  const admin = await Admin.findOne({ email: String(email).toLowerCase().trim() }).select('+password');
  if (!admin || !(await admin.matchPassword(String(password)))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  admin.lastLogin = new Date();
  await admin.save();

  res.json({ token: signToken(admin._id), admin: toPublic(admin) });
}

// GET /api/auth/me
export async function me(req, res) {
  res.json({ admin: toPublic(req.admin) });
}

// PUT /api/auth/change-password
export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: 'Current and new password are required' });
  }
  if (typeof newPassword !== 'string' || newPassword.length < 8) {
    return res.status(400).json({ message: 'New password must be at least 8 characters' });
  }

  const admin = await Admin.findById(req.admin._id).select('+password');
  if (!(await admin.matchPassword(currentPassword))) {
    return res.status(400).json({ message: 'Current password is incorrect' });
  }
  admin.password = newPassword;
  await admin.save();
  // Old tokens (other devices) are now invalid; give this session a fresh one
  res.json({ message: 'Password updated successfully', token: signToken(admin._id) });
}
