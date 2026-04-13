const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

const app = express();

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Routes
app.get('/', (req, res) => {
  res.send('Blood Connect API is running...');
});

// Auth routes
const authRoutes = require('./routes/authRoutes');
app.use('/api/auth', authRoutes);

// Donor routes
const donorRoutes = require('./routes/donorRoutes');
app.use('/api/donor', donorRoutes);

// Admin routes
const adminRoutes = require('./routes/adminRoutes');
app.use('/api/admin', adminRoutes);

// Blood request routes
const requestRoutes = require('./routes/requestRoutes');
app.use('/api/requests', requestRoutes);

// Matching routes
const matchRoutes = require('./routes/matchRoutes');
app.use('/api/match', matchRoutes);

// Dashboard routes (stats)
const dashboardRoutes = require('./routes/dashboardRoutes');
app.use('/api/dashboard', dashboardRoutes);

// Protected test route
const { protect } = require('./middleware/authMiddleware');
app.get('/api/profile', protect, (req, res) => {
  res.json({
    message: 'You are authenticated!',
    user: req.user
  });
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});