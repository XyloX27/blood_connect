const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  createBloodRequest,
  getOpenRequests,
  getRequestById,
  getMyRequests
} = require('../controllers/requestController');

// Public routes (no auth required)
router.get('/', getOpenRequests);
router.get('/:id', getRequestById);

// Protected routes (require login)
router.post('/', protect, createBloodRequest);
router.get('/my/requests', protect, getMyRequests);

module.exports = router;