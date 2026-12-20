import express from 'express';
import bcrypt from 'bcryptjs';
import { BLOOD_GROUPS, User } from '../models/User.js';
import { attachOptionalUser, signToken } from '../middleware/auth.js';

const router = express.Router();

// GET /api/auth/me
router.get('/me', attachOptionalUser, (req, res) => {
  res.json({
    success: true,
    user: req.user,
  });
});

// POST /api/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const requestedRole = String(req.body?.role || 'donor').trim().toLowerCase();
    const bloodGroup = String(req.body?.bloodGroup || '').trim();
    const phone = String(req.body?.phone || '').trim();

    if (name.length < 2 || name.length > 100) {
      return res.status(422).json({
        success: false,
        message: 'Name must be between 2 and 100 characters.',
      });
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(422).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }
    if (password.length < 6) {
      return res.status(422).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    // Self-registration only allows 'donor' or 'organizer' (admin accounts are provisioned only by seed/system)
    const role = requestedRole === 'organizer' ? 'organizer' : 'donor';

    if (bloodGroup && !BLOOD_GROUPS.includes(bloodGroup)) {
      return res.status(422).json({
        success: false,
        message: 'Invalid blood group selected.',
      });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      passwordHash,
      role,
      bloodGroup,
      phone,
    });

    const publicUser = user.toPublicJSON();
    const token = signToken(publicUser);

    return res.status(201).json({
      success: true,
      message: `${role === 'organizer' ? 'Organizer' : 'Donor'} account created successfully.`,
      token,
      user: publicUser,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!/^\S+@\S+\.\S+$/.test(email) || !password) {
      return res.status(422).json({
        success: false,
        message: 'Please provide a valid email and password.',
      });
    }

    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const publicUser = user.toPublicJSON();
    const token = signToken(publicUser);

    return res.json({
      success: true,
      message: 'Signed in successfully.',
      token,
      user: publicUser,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
