const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { verifyToken, JWT_SECRET } = require('../middleware/auth');
const memoryStore = require('../config/memoryStore');
const User = require('../models/User');
const { isConnected } = require('../config/db');

const VALID_ROLES = [
  'Owner',
  'Administrator',
  'Maintenance Manager',
  'Technician',
  'Machine Operator'
];

const DEFAULT_DEPARTMENTS = {
  Owner: 'Executive Management',
  Administrator: 'Plant Operations',
  'Maintenance Manager': 'Reliability Engineering',
  Technician: 'Mechanical Maintenance',
  'Machine Operator': 'CNC Machining Bay A'
};

const sanitizeUser = (u) => ({
  id: u.id || (u._id ? String(u._id) : undefined),
  name: u.name,
  email: u.email,
  role: u.role,
  department: u.department || DEFAULT_DEPARTMENTS[u.role] || 'Operations',
  avatar: u.avatar || '',
  phone: u.phone || ''
});

// @route   POST /api/auth/register
// @desc    Create a new user account with role & hashed password
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, department } = req.body || {};

    if (typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({ success: false, message: 'Full name is required (min 2 characters)' });
    }

    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address' });
    }

    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }

    const assignedRole = VALID_ROLES.includes(role) ? role : 'Machine Operator';
    const assignedDept =
      typeof department === 'string' && department.trim()
        ? department.trim()
        : DEFAULT_DEPARTMENTS[assignedRole];

    const existingMem = memoryStore.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (existingMem) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists' });
    }

    if (isConnected()) {
      const existingDb = await User.findOne({ email: cleanEmail });
      if (existingDb) {
        return res.status(409).json({ success: false, message: 'An account with this email already exists' });
      }
    }

    const passwordHash = await bcrypt.hash(password, 10);
    let newUser = {
      id: `usr_${Date.now()}`,
      name: name.trim(),
      email: cleanEmail,
      passwordHash,
      role: assignedRole,
      department: assignedDept,
      phone: '',
      avatar: '',
      createdAt: new Date().toISOString()
    };

    if (isConnected()) {
      const created = await User.create({
        name: newUser.name,
        email: newUser.email,
        password: passwordHash,
        role: newUser.role,
        department: newUser.department,
        avatar: newUser.avatar
      });
      newUser.id = String(created._id);
    }

    memoryStore.users.push(newUser);

    const safeUser = sanitizeUser(newUser);
    const token = jwt.sign(
      { id: safeUser.id, email: safeUser.email, role: safeUser.role, name: safeUser.name },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      token,
      user: safeUser
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/auth/login
// @desc    Email / Password Authentication
router.post('/login', async (req, res) => {
  try {
    const { email, password, role } = req.body || {};

    const rawEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const normalizedEmail = rawEmail.replace('@meinthub.com', '@mainthub.com');

    let user = null;
    if (isConnected() && rawEmail) {
      user = await User.findOne({ $or: [{ email: rawEmail }, { email: normalizedEmail }] }).lean();
    }
    if (!user) {
      user = memoryStore.users.find(
        (u) => u.email.toLowerCase() === rawEmail || u.email.toLowerCase() === normalizedEmail
      );
    }

    // Verify password against stored bcrypt hash (or upgrade legacy seeded plaintext)
    if (user && (user.passwordHash || user.password)) {
      const stored = user.passwordHash || user.password;
      const isBcryptHash = typeof stored === 'string' && /^\$2[aby]\$\d{2}\$/.test(stored);
      let valid = false;
      if (isBcryptHash) {
        valid = typeof password === 'string' && (await bcrypt.compare(password, stored));
      } else {
        valid = typeof password === 'string' && password === stored;
        if (valid && isConnected() && user._id) {
          const upgradedHash = await bcrypt.hash(password, 10);
          user.password = upgradedHash;
          await User.updateOne({ _id: user._id }, { $set: { password: upgradedHash } });
        }
      }
      if (!valid) {
        return res.status(401).json({ success: false, message: 'Invalid email or password' });
      }
    } else if (user && password !== 'password123') {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    if (!user && role && VALID_ROLES.includes(role)) {
      user = memoryStore.users.find((u) => u.role === role);
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Account not found. Please check your email or Create Account.'
      });
    }

    // Only allow role override for passwordless seeded demo profiles
    if (
      !user.passwordHash &&
      !user.password &&
      role &&
      VALID_ROLES.includes(role)
    ) {
      user.role = role;
    }

    const safeUser = sanitizeUser(user);
    const token = jwt.sign(
      { id: safeUser.id, email: safeUser.email, role: safeUser.role, name: safeUser.name },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: safeUser
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/auth/demo-switch
// @desc    Switch demo user role instantly
router.post('/demo-switch', (req, res) => {
  const { role } = req.body || {};
  const user = memoryStore.users.find((u) => u.role === role) || memoryStore.users[0];
  const safeUser = sanitizeUser(user);

  const token = jwt.sign(
    { id: safeUser.id, email: safeUser.email, role: safeUser.role, name: safeUser.name },
    JWT_SECRET,
    { expiresIn: '7d' }
  );

  res.json({
    success: true,
    token,
    user: safeUser
  });
});

// @route   GET /api/auth/me
// @desc    Get current user profile
router.get('/me', verifyToken, (req, res) => {
  const found = memoryStore.users.find((u) => u.email === req.user.email);
  res.json({ success: true, user: found ? sanitizeUser(found) : req.user });
});

// @route   PUT /api/auth/profile
// @desc    Update logged-in user's profile (name, department, phone, avatar, optional password)
router.put('/profile', verifyToken, async (req, res) => {
  try {
    const { name, department, phone, avatar, newPassword } = req.body || {};

    if (name !== undefined && (typeof name !== 'string' || name.trim().length < 2)) {
      return res.status(400).json({ success: false, message: 'Name must be at least 2 characters' });
    }

    if (newPassword !== undefined && newPassword !== '' && (typeof newPassword !== 'string' || newPassword.length < 6)) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters' });
    }

    const userEmail = (req.user?.email || '').toLowerCase();
    let memUser = memoryStore.users.find(
      (u) => u.id === req.user?.id || u.email.toLowerCase() === userEmail
    );

    const updates = {};
    if (typeof name === 'string' && name.trim()) updates.name = name.trim();
    if (typeof department === 'string') updates.department = department.trim();
    if (typeof phone === 'string') updates.phone = phone.trim();
    if (typeof avatar === 'string') updates.avatar = avatar.trim();
    if (typeof newPassword === 'string' && newPassword.length >= 6) {
      updates.passwordHash = await bcrypt.hash(newPassword, 10);
    }

    if (memUser) {
      Object.assign(memUser, updates);
    }

    if (isConnected() && userEmail) {
      const dbUpdates = { ...updates };
      if (dbUpdates.passwordHash) {
        dbUpdates.password = dbUpdates.passwordHash;
        delete dbUpdates.passwordHash;
      }
      const dbUser = await User.findOneAndUpdate(
        { email: userEmail },
        { $set: dbUpdates },
        { returnDocument: 'after' }
      );
      if (dbUser && !memUser) {
        memUser = dbUser;
      }
    }

    const updatedUser = sanitizeUser(memUser || { ...req.user, ...updates });
    const token = jwt.sign(
      { id: updatedUser.id, email: updatedUser.email, role: updatedUser.role, name: updatedUser.name },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      success: true,
      message: 'Profile updated successfully',
      token,
      user: updatedUser
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/auth/users
// @desc    List all platform users / technicians (sanitized)
router.get('/users', (req, res) => {
  res.json({ success: true, users: memoryStore.users.map(sanitizeUser) });
});

module.exports = router;
