const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { adminOnly } = require('../middleware/adminMiddleware');
const {
  getPendingDonors,
  approveDonor,
  rejectDonor,
  getAllDonors,
  getAdminStats,
  getRecentPendingDonors,
  getRequestOversight,
  getBloodGroupStats
} = require('../controllers/adminController');

// All admin routes require authentication AND admin role
router.use(protect);
router.use(adminOnly);

// Stats
router.get('/stats', getAdminStats);

// Donors
router.get('/donors/pending', getPendingDonors);
router.get('/donors/recent-pending', getRecentPendingDonors);
router.get('/donors', getAllDonors);
router.put('/donors/:id/approve', approveDonor);
router.put('/donors/:id/reject', rejectDonor);

// Requests oversight
router.get('/requests/oversight', getRequestOversight);

// Blood group stats
router.get('/blood-groups/stats', getBloodGroupStats);

module.exports = router;