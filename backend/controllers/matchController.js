const pool = require('../config/db');

// @desc    Donor accepts a blood request
// @route   POST /api/match/accept/:requestId
// @access  Private (approved donor only)
const acceptRequest = async (req, res) => {
  try {
    const userId = req.user.user_id;
    const requestId = req.params.requestId;
    const { note } = req.body;

    // Check if user is an approved donor
    const [donorRows] = await pool.query(
      `SELECT id, donor_status, is_available FROM donor_profiles WHERE user_id = ?`,
      [userId]
    );
    if (donorRows.length === 0) {
      return res.status(403).json({ message: 'You are not registered as a donor' });
    }
    const donor = donorRows[0];
    if (donor.donor_status !== 'approved') {
      return res.status(403).json({ message: 'Your donor profile is not approved yet' });
    }
    if (!donor.is_available) {
      return res.status(403).json({ message: 'You are currently marked as unavailable' });
    }

    // Check if blood request exists and is open
    const [requestRows] = await pool.query(
      `SELECT id, status, blood_group_required FROM blood_requests WHERE id = ?`,
      [requestId]
    );
    if (requestRows.length === 0) {
      return res.status(404).json({ message: 'Blood request not found' });
    }
    if (requestRows[0].status !== 'open') {
      return res.status(400).json({ message: 'This request is no longer open' });
    }

    // Check donor blood group compatibility (optional but recommended)
    const [donorBloodRows] = await pool.query(
      `SELECT blood_group FROM donor_profiles WHERE id = ?`,
      [donor.id]
    );
    const donorBloodGroup = donorBloodRows[0].blood_group;
    const requiredBloodGroup = requestRows[0].blood_group_required;

    // Simple check – you can implement full compatibility logic later
    if (donorBloodGroup !== requiredBloodGroup) {
      return res.status(400).json({ message: 'Your blood group does not match the request requirement' });
    }

    // Check if donor already accepted this request
    const [existing] = await pool.query(
      `SELECT id FROM blood_request_donors WHERE blood_request_id = ? AND donor_profile_id = ?`,
      [requestId, donor.id]
    );
    if (existing.length > 0) {
      return res.status(400).json({ message: 'You have already accepted this request' });
    }

    // Create acceptance record
    const [result] = await pool.query(
      `INSERT INTO blood_request_donors (blood_request_id, donor_profile_id, donor_note, request_donor_status)
       VALUES (?, ?, ?, 'accepted')`,
      [requestId, donor.id, note || null]
    );

    // Update blood request status to 'matched' if this is the first donor
    await pool.query(
      `UPDATE blood_requests SET status = 'matched' WHERE id = ? AND status = 'open'`,
      [requestId]
    );

    res.status(201).json({
      message: 'You have successfully accepted this blood request',
      match_id: result.insertId
    });

  } catch (error) {
    console.error('Accept request error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get donors who accepted a specific request (for requester)
// @route   GET /api/match/request/:requestId/donors
// @access  Private (requester of that request only)
const getRequestDonors = async (req, res) => {
  try {
    const userId = req.user.user_id;
    const requestId = req.params.requestId;

    // Verify the requester owns this request
    const [requestRows] = await pool.query(
      `SELECT requester_user_id FROM blood_requests WHERE id = ?`,
      [requestId]
    );
    if (requestRows.length === 0) {
      return res.status(404).json({ message: 'Blood request not found' });
    }
    if (requestRows[0].requester_user_id !== userId) {
      return res.status(403).json({ message: 'You are not the requester of this blood request' });
    }

    // Get donors with their details
    const [donors] = await pool.query(
      `SELECT 
        brd.id as match_id, brd.accepted_at, brd.request_donor_status, brd.donor_note,
        dp.id as donor_id, dp.blood_group, dp.weight_kg, dp.last_donation_date,
        u.full_name, u.phone, u.email, u.district, u.area, u.latitude, u.longitude
       FROM blood_request_donors brd
       JOIN donor_profiles dp ON brd.donor_profile_id = dp.id
       JOIN users u ON dp.user_id = u.id
       WHERE brd.blood_request_id = ?
       ORDER BY brd.accepted_at DESC`,
      [requestId]
    );

    res.json(donors);

  } catch (error) {
    console.error('Get request donors error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Donor cancels their acceptance
// @route   PUT /api/match/cancel/:matchId
// @access  Private (donor who accepted)
const cancelAcceptance = async (req, res) => {
  try {
    const userId = req.user.user_id;
    const matchId = req.params.matchId;

    // Verify donor owns this match
    const [matchRows] = await pool.query(
      `SELECT brd.id, brd.donor_profile_id, dp.user_id 
       FROM blood_request_donors brd
       JOIN donor_profiles dp ON brd.donor_profile_id = dp.id
       WHERE brd.id = ?`,
      [matchId]
    );
    if (matchRows.length === 0) {
      return res.status(404).json({ message: 'Match not found' });
    }
    if (matchRows[0].user_id !== userId) {
      return res.status(403).json({ message: 'You did not accept this request' });
    }

    // Update status to cancelled
    await pool.query(
      `UPDATE blood_request_donors SET request_donor_status = 'cancelled' WHERE id = ?`,
      [matchId]
    );

    res.json({ message: 'Acceptance cancelled successfully' });

  } catch (error) {
    console.error('Cancel acceptance error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get requests that a donor has accepted
// @route   GET /api/match/my/accepted
// @access  Private (donor)
const getMyAcceptedRequests = async (req, res) => {
  try {
    const userId = req.user.user_id;

    const [donorRows] = await pool.query(
      `SELECT id FROM donor_profiles WHERE user_id = ?`,
      [userId]
    );
    if (donorRows.length === 0) {
      return res.json([]);
    }
    const donorId = donorRows[0].id;

    const [rows] = await pool.query(
      `SELECT 
        brd.id as match_id, brd.accepted_at, brd.request_donor_status,
        br.*, u.full_name as requester_name
       FROM blood_request_donors brd
       JOIN blood_requests br ON brd.blood_request_id = br.id
       JOIN users u ON br.requester_user_id = u.id
       WHERE brd.donor_profile_id = ?
       ORDER BY brd.accepted_at DESC`,
      [donorId]
    );

    res.json(rows);

  } catch (error) {
    console.error('Get my accepted requests error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  acceptRequest,
  getRequestDonors,
  cancelAcceptance,
  getMyAcceptedRequests
};