const pool = require('../config/db');

// ========== EXISTING FUNCTIONS ==========

// @desc    Submit a new donor profile (or re-apply if rejected)
// @route   POST /api/donor/profile
// @access  Private (any logged-in user)
const createDonorProfile = async (req, res) => {
  try {
    const userId = req.user.user_id;
    const {
      blood_group,
      weight_kg,
      height_cm,
      has_chronic_disease,
      chronic_disease_details,
      last_donation_date,
      availability_radius_km,
      nid_number,
      nid_front_image_url,
      nid_back_image_url,
      submitted_blood_group
    } = req.body;

    // Basic validation
    if (!blood_group || !weight_kg) {
      return res.status(400).json({ message: 'Blood group and weight are required' });
    }

    // Check if user already has a donor profile
    const [existing] = await pool.query(
      'SELECT id, donor_status FROM donor_profiles WHERE user_id = ?',
      [userId]
    );

    let donorProfileId;

    if (existing.length === 0) {
      // Create new donor profile
      const [result] = await pool.query(
        `INSERT INTO donor_profiles 
         (user_id, blood_group, weight_kg, height_cm, has_chronic_disease, chronic_disease_details, 
          last_donation_date, availability_radius_km, donor_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
        [userId, blood_group, weight_kg, height_cm || null, has_chronic_disease || false,
         chronic_disease_details || null, last_donation_date || null, availability_radius_km || 10]
      );
      donorProfileId = result.insertId;
    } else {
      // If profile exists and was rejected, allow re-submission
      if (existing[0].donor_status === 'rejected') {
        donorProfileId = existing[0].id;
        await pool.query(
          `UPDATE donor_profiles SET 
            blood_group = ?, weight_kg = ?, height_cm = ?, has_chronic_disease = ?, 
            chronic_disease_details = ?, last_donation_date = ?, availability_radius_km = ?,
            donor_status = 'pending', rejection_reason = NULL, approval_date = NULL, approved_by_user_id = NULL
           WHERE id = ?`,
          [blood_group, weight_kg, height_cm || null, has_chronic_disease || false,
           chronic_disease_details || null, last_donation_date || null, availability_radius_km || 10, donorProfileId]
        );
      } else {
        return res.status(400).json({ 
          message: `You already have a donor profile with status: ${existing[0].donor_status}` 
        });
      }
    }

    // Create verification request if NID info provided
    if (nid_number || submitted_blood_group) {
      await pool.query(
        `INSERT INTO donor_verification_requests 
         (donor_profile_id, nid_number, nid_front_image_url, nid_back_image_url, submitted_blood_group, verification_status)
         VALUES (?, ?, ?, ?, ?, 'pending')`,
        [donorProfileId, nid_number || null, nid_front_image_url || null, 
         nid_back_image_url || null, submitted_blood_group || blood_group]
      );
    }

    // Update user role to 'donor' if currently 'user'
    await pool.query(
      `UPDATE users SET role = 'donor' WHERE id = ? AND role = 'user'`,
      [userId]
    );

    res.status(201).json({
      message: 'Donor profile submitted successfully. Awaiting admin approval.',
      donor_profile_id: donorProfileId
    });

  } catch (error) {
    console.error('Create donor profile error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get current user's donor profile
// @route   GET /api/donor/profile
// @access  Private
const getMyDonorProfile = async (req, res) => {
  try {
    const userId = req.user.user_id;

    const [rows] = await pool.query(
      `SELECT dp.*, 
        (SELECT verification_status FROM donor_verification_requests 
         WHERE donor_profile_id = dp.id ORDER BY created_at DESC LIMIT 1) as verification_status,
        (SELECT review_notes FROM donor_verification_requests 
         WHERE donor_profile_id = dp.id ORDER BY created_at DESC LIMIT 1) as review_notes
       FROM donor_profiles dp
       WHERE dp.user_id = ?`,
      [userId]
    );

    if (rows.length === 0) {
      return res.json({ has_profile: false, profile: null });
    }

    res.json({
      has_profile: true,
      profile: rows[0]
    });

  } catch (error) {
    console.error('Get donor profile error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Update donor availability status
// @route   PUT /api/donor/availability
// @access  Private (donor only)
const updateAvailability = async (req, res) => {
  try {
    const userId = req.user.user_id;
    const { is_available } = req.body;

    if (typeof is_available !== 'boolean') {
      return res.status(400).json({ message: 'is_available must be a boolean' });
    }

    const [result] = await pool.query(
      `UPDATE donor_profiles SET is_available = ? WHERE user_id = ?`,
      [is_available, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Donor profile not found' });
    }

    res.json({ message: `Availability updated to ${is_available}` });

  } catch (error) {
    console.error('Update availability error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get eligible donors for regular user directory
// @route   GET /api/donor/eligible
// @access  Private (any logged-in user)
const getEligibleDonors = async (req, res) => {
  try {
    const { blood_group, district, area } = req.query;
    
    let query = `
      SELECT 
        dp.id as donor_id,
        u.full_name,
        u.district,
        u.area,
        dp.blood_group,
        dp.last_donation_date,
        dp.is_available,
        dp.availability_radius_km
      FROM donor_profiles dp
      JOIN users u ON dp.user_id = u.id
      WHERE dp.donor_status = 'approved'
        AND dp.is_available = TRUE
        AND (dp.last_donation_date IS NULL OR dp.last_donation_date <= DATE_SUB(CURDATE(), INTERVAL 3 MONTH))
    `;
    const params = [];

    if (blood_group) {
      query += ' AND dp.blood_group = ?';
      params.push(blood_group);
    }
    if (district) {
      query += ' AND u.district = ?';
      params.push(district);
    }
    if (area) {
      query += ' AND u.area LIKE ?';
      params.push(`%${area}%`);
    }

    query += ' ORDER BY dp.last_donation_date DESC';

    const [rows] = await pool.query(query, params);
    res.json(rows);
  } catch (error) {
    console.error('Get eligible donors error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Contact a specific donor (create private blood request)
// @route   POST /api/donor/:donorId/contact
// @access  Private
const contactDonor = async (req, res) => {
  try {
    const requesterUserId = req.user.user_id;
    const donorProfileId = req.params.donorId;
    const { patient_name, patient_age, patient_gender, blood_group_required, units_needed, hospital_name, contact_phone, contact_name, reason, urgency_level } = req.body;

    // Validate donor exists and is eligible
    const [donorRows] = await pool.query(
      `SELECT dp.id, dp.user_id, u.full_name 
       FROM donor_profiles dp 
       JOIN users u ON dp.user_id = u.id 
       WHERE dp.id = ? AND dp.donor_status = 'approved' AND dp.is_available = TRUE`,
      [donorProfileId]
    );
    if (donorRows.length === 0) {
      return res.status(404).json({ message: 'Donor not found or not available' });
    }

    // Create a private blood request
    const [requestResult] = await pool.query(
      `INSERT INTO blood_requests 
       (requester_user_id, patient_name, patient_age, patient_gender, blood_group_required,
        units_needed, hospital_name, contact_name, contact_phone, reason, urgency_level, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open')`,
      [requesterUserId, patient_name, patient_age || null, patient_gender || null, blood_group_required,
       units_needed || 1, hospital_name, contact_name, contact_phone, reason || null, urgency_level || 'medium']
    );
    const requestId = requestResult.insertId;

    // Link the donor to this request directly
    await pool.query(
      `INSERT INTO blood_request_donors (blood_request_id, donor_profile_id, request_donor_status)
       VALUES (?, ?, 'awaiting_requester_confirmation')`,
      [requestId, donorProfileId]
    );

    // Notify the donor
    await pool.query(
      `INSERT INTO notifications (user_id, type, title, message, reference_type, reference_id)
       VALUES (?, 'nearby_blood_request', 'New Direct Blood Request', ?, 'blood_request', ?)`,
      [donorRows[0].user_id, `You have a direct request from a patient: ${patient_name}.`, requestId]
    );

    res.status(201).json({
      message: 'Contact request sent to donor',
      request_id: requestId
    });
  } catch (error) {
    console.error('Contact donor error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Submit health declaration
// @route   POST /api/donor/health-declaration
// @access  Private
const submitHealthDeclaration = async (req, res) => {
  try {
    const userId = req.user.user_id;
    const {
      is_currently_healthy,
      has_chronic_disease,
      disease_details,
      is_on_medication,
      medication_details,
      recent_surgery,
      recent_surgery_details,
      recent_infection,
      recent_tattoo_or_piercing,
      eligible_based_on_form
    } = req.body;

    // Get donor profile ID
    const [donorRows] = await pool.query(
      'SELECT id FROM donor_profiles WHERE user_id = ?',
      [userId]
    );
    if (donorRows.length === 0) {
      return res.status(404).json({ message: 'Donor profile not found' });
    }

    await pool.query(
      `INSERT INTO donor_health_declarations 
       (donor_profile_id, is_currently_healthy, has_chronic_disease, disease_details,
        is_on_medication, medication_details, recent_surgery, recent_surgery_details,
        recent_infection, recent_tattoo_or_piercing, eligible_based_on_form, declared_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [donorRows[0].id, is_currently_healthy || true, has_chronic_disease || false, disease_details || null,
       is_on_medication || false, medication_details || null, recent_surgery || false, recent_surgery_details || null,
       recent_infection || false, recent_tattoo_or_piercing || false, eligible_based_on_form || true]
    );

    res.status(201).json({ message: 'Health declaration submitted successfully' });
  } catch (error) {
    console.error('Health declaration error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  createDonorProfile,
  getMyDonorProfile,
  updateAvailability,
  getEligibleDonors,
  contactDonor,
  submitHealthDeclaration
};