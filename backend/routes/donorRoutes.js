const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  createDonorProfile,
  getMyDonorProfile,
  updateAvailability,
  getEligibleDonors,
  contactDonor,
  submitHealthDeclaration
} = require('../controllers/donorController');

// All routes protected
router.use(protect);

// POST /api/donor/profile - Submit donor application
router.post('/profile', createDonorProfile);

// GET /api/donor/profile - Get own donor profile
router.get('/profile', getMyDonorProfile);

// PUT /api/donor/availability - Toggle availability
router.put('/availability', updateAvailability);

// GET /api/donor/eligible - Get eligible donors for directory
router.get('/eligible', getEligibleDonors);

// POST /api/donor/:donorId/contact - Contact a specific donor
router.post('/:donorId/contact', contactDonor);

// POST /api/donor/health-declaration - Submit health declaration
router.post('/health-declaration', submitHealthDeclaration);

module.exports = router;