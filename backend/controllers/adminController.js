const pool = require('../config/db');

// ========== EXISTING FUNCTIONS ==========

// @desc    Get all pending donor profiles
// @route   GET /api/admin/donors/pending
// @access  Admin only
const getPendingDonors = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT 
        dp.id, dp.user_id, dp.blood_group, dp.weight_kg, dp.height_cm,
        dp.has_chronic_disease, dp.chronic_disease_details, dp.last_donation_date,
        dp.donor_status, dp.created_at,
        u.full_name, u.email, u.phone, u.district, u.area,
        dvr.nid_number, dvr.nid_front_image_url, dvr.nid_back_image_url,
        dvr.submitted_blood_group, dvr.verification_status
       FROM donor_profiles dp
       JOIN users u ON dp.user_id = u.id
       LEFT JOIN donor_verification_requests dvr ON dp.id = dvr.donor_profile_id
       WHERE dp.donor_status = 'pending'
       ORDER BY dp.created_at DESC`
    );
    res.json(rows);
  } catch (error) {
    console.error('Get pending donors error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Approve a donor profile
// @route   PUT /api/admin/donors/:id/approve
// @access  Admin only
const approveDonor = async (req, res) => {
  try {
    const donorId = req.params.id;
    const adminUserId = req.user.user_id;

    const [donorRows] = await pool.query(
      'SELECT id, donor_status FROM donor_profiles WHERE id = ?',
      [donorId]
    );
    if (donorRows.length === 0) {
      return res.status(404).json({ message: 'Donor profile not found' });
    }
    if (donorRows[0].donor_status !== 'pending') {
      return res.status(400).json({ message: 'Donor is not in pending status' });
    }

    await pool.query(
      `UPDATE donor_profiles 
       SET donor_status = 'approved', approval_date = NOW(), approved_by_user_id = ?
       WHERE id = ?`,
      [adminUserId, donorId]
    );

    await pool.query(
      `UPDATE donor_verification_requests 
       SET verification_status = 'approved', reviewed_by_user_id = ?, reviewed_at = NOW()
       WHERE donor_profile_id = ?`,
      [adminUserId, donorId]
    );

    await pool.query(
      `INSERT INTO admin_activity_logs (admin_user_id, action_type, target_type, target_id, notes)
       VALUES (?, 'approve_donor', 'donor_profile', ?, ?)`,
      [adminUserId, donorId, 'Donor profile approved']
    );

    res.json({ message: 'Donor approved successfully' });

  } catch (error) {
    console.error('Approve donor error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Reject a donor profile
// @route   PUT /api/admin/donors/:id/reject
// @access  Admin only
const rejectDonor = async (req, res) => {
  try {
    const donorId = req.params.id;
    const { reason } = req.body;
    const adminUserId = req.user.user_id;

    if (!reason) {
      return res.status(400).json({ message: 'Rejection reason is required' });
    }

    const [donorRows] = await pool.query(
      'SELECT id, donor_status FROM donor_profiles WHERE id = ?',
      [donorId]
    );
    if (donorRows.length === 0) {
      return res.status(404).json({ message: 'Donor profile not found' });
    }
    if (donorRows[0].donor_status !== 'pending') {
      return res.status(400).json({ message: 'Donor is not in pending status' });
    }

    await pool.query(
      `UPDATE donor_profiles 
       SET donor_status = 'rejected', rejection_reason = ?, approved_by_user_id = ?
       WHERE id = ?`,
      [reason, adminUserId, donorId]
    );

    await pool.query(
      `UPDATE donor_verification_requests 
       SET verification_status = 'rejected', reviewed_by_user_id = ?, reviewed_at = NOW(), review_notes = ?
       WHERE donor_profile_id = ?`,
      [adminUserId, reason, donorId]
    );

    await pool.query(
      `INSERT INTO admin_activity_logs (admin_user_id, action_type, target_type, target_id, notes)
       VALUES (?, 'reject_donor', 'donor_profile', ?, ?)`,
      [adminUserId, donorId, reason]
    );

    res.json({ message: 'Donor rejected successfully' });

  } catch (error) {
    console.error('Reject donor error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get all donors (with filters)
// @route   GET /api/admin/donors
// @access  Admin only
const getAllDonors = async (req, res) => {
  try {
    const { status, blood_group } = req.query;
    let query = `
      SELECT dp.*, u.full_name, u.email, u.phone, u.district
      FROM donor_profiles dp
      JOIN users u ON dp.user_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (status) {
      query += ' AND dp.donor_status = ?';
      params.push(status);
    }
    if (blood_group) {
      query += ' AND dp.blood_group = ?';
      params.push(blood_group);
    }

    query += ' ORDER BY dp.created_at DESC';

    const [rows] = await pool.query(query, params);
    res.json(rows);
  } catch (error) {
    console.error('Get all donors error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ========== NEW ADMIN DASHBOARD FUNCTIONS ==========

// @desc    Get admin dashboard stats
// @route   GET /api/admin/stats
// @access  Admin only
const getAdminStats = async (req, res) => {
  try {
    // Pending donor verifications
    const [pendingDonors] = await pool.query(
      "SELECT COUNT(*) as count FROM donor_profiles WHERE donor_status = 'pending'"
    );
    
    // Blood proof reviews (verification requests pending)
    const [bloodProofReviews] = await pool.query(
      "SELECT COUNT(*) as count FROM donor_verification_requests WHERE verification_status = 'pending'"
    );
    
    // Active blood requests (open or matched)
    const [activeRequests] = await pool.query(
      "SELECT COUNT(*) as count FROM blood_requests WHERE status IN ('open', 'matched', 'in_progress')"
    );
    
    // Completion approvals (requests with status 'awaiting_requester_confirmation')
    const [completionApprovals] = await pool.query(
      "SELECT COUNT(*) as count FROM blood_request_donors WHERE request_donor_status = 'awaiting_requester_confirmation'"
    );

    res.json({
      pendingVerifications: pendingDonors[0].count,
      bloodProofReviews: bloodProofReviews[0].count,
      activeRequests: activeRequests[0].count,
      completionApprovals: completionApprovals[0].count
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get recent donor verification queue (latest 5 pending)
// @route   GET /api/admin/donors/recent-pending
// @access  Admin only
const getRecentPendingDonors = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT 
        dp.id, dp.user_id, dp.blood_group, dp.donor_status, dp.created_at,
        u.full_name, u.district, u.area,
        dvr.nid_front_image_url, dvr.nid_back_image_url, dvr.verification_status
       FROM donor_profiles dp
       JOIN users u ON dp.user_id = u.id
       LEFT JOIN donor_verification_requests dvr ON dp.id = dvr.donor_profile_id
       WHERE dp.donor_status = 'pending'
       ORDER BY dp.created_at DESC
       LIMIT 5`
    );
    res.json(rows);
  } catch (error) {
    console.error('Recent pending donors error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get request oversight data (open/matched requests)
// @route   GET /api/admin/requests/oversight
// @access  Admin only
const getRequestOversight = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT 
        br.id, br.patient_name, br.blood_group_required, br.units_needed,
        br.hospital_name, br.status, br.urgency_level, br.created_at,
        u.full_name as requester_name,
        (SELECT COUNT(*) FROM blood_request_donors WHERE blood_request_id = br.id) as donor_count
       FROM blood_requests br
       JOIN users u ON br.requester_user_id = u.id
       WHERE br.status IN ('open', 'matched', 'in_progress')
       ORDER BY 
         CASE br.urgency_level 
           WHEN 'critical' THEN 1 
           WHEN 'high' THEN 2 
           WHEN 'medium' THEN 3 
           WHEN 'low' THEN 4 
         END,
         br.created_at DESC
       LIMIT 10`
    );
    res.json(rows);
  } catch (error) {
    console.error('Request oversight error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get live blood group stats (available donors count by blood group)
// @route   GET /api/admin/blood-groups/stats
// @access  Admin only
const getBloodGroupStats = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT blood_group, COUNT(*) as count 
       FROM donor_profiles 
       WHERE donor_status = 'approved' AND is_available = TRUE
       GROUP BY blood_group
       ORDER BY blood_group`
    );
    res.json(rows);
  } catch (error) {
    console.error('Blood group stats error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  getPendingDonors,
  approveDonor,
  rejectDonor,
  getAllDonors,
  getAdminStats,
  getRecentPendingDonors,
  getRequestOversight,
  getBloodGroupStats
};