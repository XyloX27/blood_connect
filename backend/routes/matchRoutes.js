const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  acceptRequest,
  getRequestDonors,
  cancelAcceptance,
  getMyAcceptedRequests
} = require('../controllers/matchController');

// All routes require authentication
router.use(protect);

// Donor accepts a request
router.post('/accept/:requestId', acceptRequest);

// Get donors for a specific request (requester only)
router.get('/request/:requestId/donors', getRequestDonors);

// Cancel acceptance (donor)
router.put('/cancel/:matchId', cancelAcceptance);

// Get all requests accepted by current donor
router.get('/my/accepted', getMyAcceptedRequests);

module.exports = router;