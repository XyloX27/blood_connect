const pool = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// @desc    Register a new user
// @route   POST /api/auth/register
const registerUser = async (req, res) => {
  try {
    const { full_name, email, phone, password } = req.body;

    // Basic validation
    if (!full_name || !email || !phone || !password) {
      return res.status(400).json({ message: 'Please fill all required fields' });
    }

    // Check if user already exists (by email or phone)
    const [existing] = await pool.query(
      'SELECT id FROM users WHERE email = ? OR phone = ?',
      [email, phone]
    );
    if (existing.length > 0) {
      return res.status(400).json({ message: 'User with that email or phone already exists' });
    }

    // Hash the password
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    // ALWAYS create as regular user – ignore any role sent from client
    const [result] = await pool.query(
      `INSERT INTO users (full_name, email, phone, password_hash, role)
       VALUES (?, ?, ?, ?, 'user')`,
      [full_name, email, phone, password_hash]
    );

    res.status(201).json({
      message: 'User registered successfully',
      user_id: result.insertId,
      role: 'user'
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
// @desc    Login user
// @route   POST /api/auth/login
const loginUser = async (req, res) => {
  try {
    const { email, phone, password } = req.body;

    // Must provide either email or phone
    if (!email && !phone) {
      return res.status(400).json({ message: 'Please provide email or phone' });
    }
    if (!password) {
      return res.status(400).json({ message: 'Please provide password' });
    }

    // Find user by email OR phone
    let query = 'SELECT * FROM users WHERE ';
    let value;
    if (email) {
      query += 'email = ?';
      value = email;
    } else {
      query += 'phone = ?';
      value = phone;
    }

    const [rows] = await pool.query(query, [value]);
    if (rows.length === 0) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const user = rows[0];

    // Check password
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Check if account is active
    if (user.account_status !== 'active') {
      return res.status(403).json({ message: 'Account is not active. Please contact support.' });
    }

    // Create JWT payload
    const payload = {
      user_id: user.id,
      role: user.role,
      email: user.email
    };

    // Generate token (expires in 7 days)
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' });

    // Return user info and token
    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        phone: user.phone,
        role: user.role
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = { registerUser, loginUser };