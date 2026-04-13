const pool = require('../config/db');

const getDashboardStats = async (req, res) => {
  try {
    // Count active (open) blood requests
    const [activeRequests] = await pool.query(
      "SELECT COUNT(*) as count FROM blood_requests WHERE status = 'open'"
    );
    
    // Count available approved donors (last donation > 3 months or null)
    const [availableDonors] = await pool.query(
      `SELECT COUNT(*) as count FROM donor_profiles 
       WHERE donor_status = 'approved' AND is_available = TRUE 
       AND (last_donation_date IS NULL OR last_donation_date <= DATE_SUB(CURDATE(), INTERVAL 3 MONTH))`
    );
    
    // Count successful donations (donation_records)
    const [successfulDonations] = await pool.query(
      "SELECT COUNT(*) as count FROM donation_records"
    );
    
    // Count pending confirmations (blood_request_donors with status 'awaiting_requester_confirmation')
    const [pendingConfirmations] = await pool.query(
      "SELECT COUNT(*) as count FROM blood_request_donors WHERE request_donor_status = 'awaiting_requester_confirmation'"
    );
    
    res.json({
      activeRequests: activeRequests[0].count,
      availableDonors: availableDonors[0].count,
      successfulDonations: successfulDonations[0].count,
      pendingConfirmations: pendingConfirmations[0].count
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { getDashboardStats };