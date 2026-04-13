const pool = require('../config/db');

// @desc    Create a new blood request
// @route   POST /api/requests
// @access  Private (any logged-in user)
const createBloodRequest = async (req, res) => {
  try {
    const userId = req.user.user_id;
    const {
      patient_name,
      patient_age,
      patient_gender,
      blood_group_required,
      units_needed,
      hospital_name,
      hospital_address,
      division,
      district,
      upazila,
      area,
      latitude,
      longitude,
      contact_name,
      contact_phone,
      reason,
      urgency_level,
      needed_by
    } = req.body;

    // Basic validation
    if (!patient_name || !blood_group_required || !hospital_name || !contact_name || !contact_phone) {
      return res.status(400).json({ 
        message: 'Patient name, blood group, hospital, contact name and phone are required' 
      });
    }

    const [result] = await pool.query(
      `INSERT INTO blood_requests 
       (requester_user_id, patient_name, patient_age, patient_gender, blood_group_required,
        units_needed, hospital_name, hospital_address, division, district, upazila, area,
        latitude, longitude, contact_name, contact_phone, reason, urgency_level, needed_by, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open')`,
      [
        userId, patient_name, patient_age || null, patient_gender || null, blood_group_required,
        units_needed || 1, hospital_name, hospital_address || null, division || null,
        district || null, upazila || null, area || null, latitude || null, longitude || null,
        contact_name, contact_phone, reason || null, urgency_level || 'medium', needed_by || null
      ]
    );

    res.status(201).json({
      message: 'Blood request created successfully',
      request_id: result.insertId
    });

  } catch (error) {
    console.error('Create blood request error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get all open blood requests (public/donor view)
// @route   GET /api/requests
// @access  Public (no auth required, but can be protected later)
const getOpenRequests = async (req, res) => {
  try {
    const { blood_group, district, urgency } = req.query;

    let query = `
      SELECT br.*, u.full_name as requester_name
      FROM blood_requests br
      JOIN users u ON br.requester_user_id = u.id
      WHERE br.status = 'open'
    `;
    const params = [];

    if (blood_group) {
      query += ' AND br.blood_group_required = ?';
      params.push(blood_group);
    }
    if (district) {
      query += ' AND br.district = ?';
      params.push(district);
    }
    if (urgency) {
      query += ' AND br.urgency_level = ?';
      params.push(urgency);
    }

    query += ' ORDER BY br.created_at DESC';

    const [rows] = await pool.query(query, params);
    res.json(rows);

  } catch (error) {
    console.error('Get open requests error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get single blood request by ID
// @route   GET /api/requests/:id
// @access  Public
const getRequestById = async (req, res) => {
  try {
    const requestId = req.params.id;

    const [rows] = await pool.query(
      `SELECT br.*, u.full_name as requester_name, u.email as requester_email, u.phone as requester_phone
       FROM blood_requests br
       JOIN users u ON br.requester_user_id = u.id
       WHERE br.id = ?`,
      [requestId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Blood request not found' });
    }

    res.json(rows[0]);

  } catch (error) {
    console.error('Get request by id error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get blood requests created by logged-in user
// @route   GET /api/requests/my
// @access  Private
const getMyRequests = async (req, res) => {
  try {
    const userId = req.user.user_id;

    const [rows] = await pool.query(
      `SELECT * FROM blood_requests WHERE requester_user_id = ? ORDER BY created_at DESC`,
      [userId]
    );

    res.json(rows);

  } catch (error) {
    console.error('Get my requests error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  createBloodRequest,
  getOpenRequests,
  getRequestById,
  getMyRequests
};