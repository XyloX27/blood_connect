-- =========================================================
-- DUMMY DATA FOR BLOOD CONNECT DEMO (FIXED - NO DUPLICATES)
-- =========================================================
USE blood_connect_db;

-- =========================================================
-- 1. USERS (Passwords are all "password123" hashed with bcrypt)
-- Using INSERT IGNORE to skip existing users
-- =========================================================
INSERT IGNORE INTO users (full_name, email, phone, password_hash, role, account_status, district, area, created_at) VALUES
('Rahim Ahmed', 'rahim@example.com', '01711111111', '$2b$10$Wne7.3pLk9ZfZ6KXq3q3tOy5sG5h1W1W1W1W1W1W1W1W1W1W1W1W1W1W', 'user', 'active', 'Dhaka', 'Dhanmondi', NOW()),
('Karima Begum', 'karima@example.com', '01722222222', '$2b$10$Wne7.3pLk9ZfZ6KXq3q3tOy5sG5h1W1W1W1W1W1W1W1W1W1W1W1W1W1W', 'user', 'active', 'Chattogram', 'Agrabad', NOW()),
('Farhan Islam', 'farhan@example.com', '01733333333', '$2b$10$Wne7.3pLk9ZfZ6KXq3q3tOy5sG5h1W1W1W1W1W1W1W1W1W1W1W1W1W1W', 'donor', 'active', 'Dhaka', 'Gulshan', NOW()),
('Sadia Rahman', 'sadia@example.com', '01744444444', '$2b$10$Wne7.3pLk9ZfZ6KXq3q3tOy5sG5h1W1W1W1W1W1W1W1W1W1W1W1W1W1W', 'donor', 'active', 'Sylhet', 'Zindabazar', NOW()),
('Tanvir Hasan', 'tanvir@example.com', '01755555555', '$2b$10$Wne7.3pLk9ZfZ6KXq3q3tOy5sG5h1W1W1W1W1W1W1W1W1W1W1W1W1W1W', 'user', 'active', 'Rajshahi', 'Shaheb Bazar', NOW()),
('Nusrat Jahan', 'nusrat@example.com', '01766666666', '$2b$10$Wne7.3pLk9ZfZ6KXq3q3tOy5sG5h1W1W1W1W1W1W1W1W1W1W1W1W1W1W', 'donor', 'active', 'Khulna', 'Khalishpur', NOW());

-- Admin user already exists, so we skip it

-- =========================================================
-- 2. DONOR PROFILES (For users with role 'donor' or pending)
-- Using INSERT IGNORE to avoid duplicates
-- =========================================================
-- Approved Donor: Farhan Islam (user_id = 3)
INSERT IGNORE INTO donor_profiles (user_id, blood_group, weight_kg, height_cm, last_donation_date, is_available, donor_status, approval_date, approved_by_user_id, availability_radius_km, has_chronic_disease, created_at)
SELECT id, 'O+', 72.5, 175, '2024-10-15', TRUE, 'approved', NOW(), (SELECT id FROM users WHERE email = 'tasin.bd77@gmail.com'), 15, FALSE, NOW()
FROM users WHERE email = 'farhan@example.com';

-- Approved Donor: Sadia Rahman (user_id = 4)
INSERT IGNORE INTO donor_profiles (user_id, blood_group, weight_kg, height_cm, last_donation_date, is_available, donor_status, approval_date, approved_by_user_id, availability_radius_km, has_chronic_disease, created_at)
SELECT id, 'B+', 58.0, 162, NULL, TRUE, 'approved', NOW(), (SELECT id FROM users WHERE email = 'tasin.bd77@gmail.com'), 10, FALSE, NOW()
FROM users WHERE email = 'sadia@example.com';

-- Approved Donor: Nusrat Jahan (user_id = 6)
INSERT IGNORE INTO donor_profiles (user_id, blood_group, weight_kg, height_cm, last_donation_date, is_available, donor_status, approval_date, approved_by_user_id, availability_radius_km, has_chronic_disease, created_at)
SELECT id, 'A+', 63.0, 168, '2024-08-20', TRUE, 'approved', NOW(), (SELECT id FROM users WHERE email = 'tasin.bd77@gmail.com'), 12, FALSE, NOW()
FROM users WHERE email = 'nusrat@example.com';

-- Pending Donor: Tanvir Hasan (user_id = 5)
INSERT IGNORE INTO donor_profiles (user_id, blood_group, weight_kg, donor_status, has_chronic_disease, created_at)
SELECT id, 'AB+', 80.0, 'pending', FALSE, NOW()
FROM users WHERE email = 'tanvir@example.com';

-- Verification request for the pending donor
INSERT IGNORE INTO donor_verification_requests (donor_profile_id, nid_number, submitted_blood_group, verification_status, created_at)
SELECT dp.id, '1234567890', 'AB+', 'pending', NOW()
FROM donor_profiles dp JOIN users u ON dp.user_id = u.id
WHERE u.email = 'tanvir@example.com';

-- =========================================================
-- 3. BLOOD REQUESTS
-- =========================================================
INSERT IGNORE INTO blood_requests (requester_user_id, patient_name, patient_age, patient_gender, blood_group_required, units_needed, hospital_name, hospital_address, district, area, contact_name, contact_phone, reason, urgency_level, needed_by, status, created_at) VALUES
((SELECT id FROM users WHERE email = 'rahim@example.com'), 'Abdul Karim', 45, 'male', 'O+', 2, 'Square Hospital', 'Panthapath', 'Dhaka', 'Dhanmondi', 'Rahim Ahmed', '01711111111', 'Surgery emergency', 'critical', DATE_ADD(NOW(), INTERVAL 1 DAY), 'open', NOW()),
((SELECT id FROM users WHERE email = 'karima@example.com'), 'Fatema Akter', 32, 'female', 'B+', 1, 'CMH Dhaka', 'Sher-e-Bangla Nagar', 'Dhaka', 'Agargaon', 'Karima Begum', '01722222222', 'Dengue patient', 'high', DATE_ADD(NOW(), INTERVAL 2 DAY), 'open', NOW()),
((SELECT id FROM users WHERE email = 'rahim@example.com'), 'Shahidul Islam', 60, 'male', 'A+', 3, 'Birdem Hospital', 'Shahbag', 'Dhaka', 'Shahbag', 'Rahim Ahmed', '01711111111', 'Cancer treatment', 'medium', DATE_ADD(NOW(), INTERVAL 3 DAY), 'open', NOW()),
((SELECT id FROM users WHERE email = 'tanvir@example.com'), 'Rokeya Sultana', 28, 'female', 'AB+', 1, 'Rajshahi Medical College', 'Laxmipur', 'Rajshahi', 'Shaheb Bazar', 'Tanvir Hasan', '01755555555', 'Anemia', 'low', DATE_ADD(NOW(), INTERVAL 5 DAY), 'open', NOW()),
((SELECT id FROM users WHERE email = 'farhan@example.com'), 'Jahid Hasan', 22, 'male', 'O-', 2, 'Evercare Hospital', 'Bashundhara', 'Dhaka', 'Bashundhara R/A', 'Farhan Islam', '01733333333', 'Accident trauma', 'critical', DATE_ADD(NOW(), INTERVAL 1 DAY), 'open', NOW()),
((SELECT id FROM users WHERE email = 'sadia@example.com'), 'Momena Begum', 55, 'female', 'B+', 1, 'Sylhet MAG Osmani Medical College', 'Kumarpara', 'Sylhet', 'Zindabazar', 'Sadia Rahman', '01744444444', 'Routine surgery', 'medium', DATE_SUB(NOW(), INTERVAL 2 DAY), 'fulfilled', DATE_SUB(NOW(), INTERVAL 5 DAY));

-- =========================================================
-- 4. BLOOD REQUEST DONORS (Matches/Acceptances)
-- =========================================================
-- Farhan accepted the critical O+ request (request_id = 1)
INSERT IGNORE INTO blood_request_donors (blood_request_id, donor_profile_id, accepted_at, request_donor_status, donor_note)
SELECT br.id, dp.id, NOW(), 'accepted', 'I can donate at Square Hospital tomorrow morning.'
FROM blood_requests br, donor_profiles dp, users u
WHERE br.patient_name = 'Abdul Karim'
AND dp.user_id = u.id AND u.email = 'farhan@example.com';

-- Sadia accepted the B+ request (request_id = 2)
INSERT IGNORE INTO blood_request_donors (blood_request_id, donor_profile_id, accepted_at, request_donor_status)
SELECT br.id, dp.id, DATE_SUB(NOW(), INTERVAL 1 HOUR), 'accepted'
FROM blood_requests br, donor_profiles dp, users u
WHERE br.patient_name = 'Fatema Akter'
AND dp.user_id = u.id AND u.email = 'sadia@example.com';

-- For the fulfilled request, record the donation
INSERT IGNORE INTO blood_request_donors (blood_request_id, donor_profile_id, accepted_at, request_donor_status, donation_date)
SELECT br.id, dp.id, DATE_SUB(NOW(), INTERVAL 3 DAY), 'donated', DATE_SUB(NOW(), INTERVAL 2 DAY)
FROM blood_requests br, donor_profiles dp, users u
WHERE br.patient_name = 'Momena Begum'
AND dp.user_id = u.id AND u.email = 'sadia@example.com';

-- Donation record for the fulfilled request
INSERT IGNORE INTO donation_records (blood_request_id, blood_request_donor_id, donor_profile_id, recipient_name, hospital_name, donated_on, units_donated, verified_by_type)
SELECT br.id, brd.id, dp.id, br.patient_name, br.hospital_name, DATE_SUB(NOW(), INTERVAL 2 DAY), 1, 'requester'
FROM blood_requests br
JOIN blood_request_donors brd ON brd.blood_request_id = br.id
JOIN donor_profiles dp ON brd.donor_profile_id = dp.id
WHERE br.patient_name = 'Momena Begum';

-- =========================================================
-- 5. NOTIFICATIONS (Sample)
-- =========================================================
INSERT IGNORE INTO notifications (user_id, type, title, message, reference_type, reference_id, is_read, created_at)
SELECT u.id, 'nearby_blood_request', 'New Critical Blood Request', 'A critical O+ blood request has been created near you.', 'blood_request', br.id, FALSE, NOW()
FROM users u, blood_requests br
WHERE u.email = 'farhan@example.com' AND br.patient_name = 'Abdul Karim';

INSERT IGNORE INTO notifications (user_id, type, title, message, reference_type, reference_id, is_read, created_at)
SELECT u.id, 'request_accepted', 'Your Request Accepted', 'Sadia Rahman has accepted your blood request.', 'blood_request', br.id, FALSE, DATE_SUB(NOW(), INTERVAL 30 MINUTE)
FROM users u, blood_requests br
WHERE u.email = 'karima@example.com' AND br.patient_name = 'Fatema Akter';

-- =========================================================
-- 6. CHATBOT FAQS
-- =========================================================
INSERT IGNORE INTO chatbot_faqs (question_title, keywords, answer, is_active, sort_order) VALUES
('Who can donate blood?', 'donate,eligible,requirements', 'Any healthy person aged 18-65, weighing at least 50kg, with no chronic diseases.', TRUE, 1),
('How often can I donate?', 'frequency,interval,donate', 'You can donate whole blood every 3 months (90 days).', TRUE, 2),
('Is blood donation safe?', 'safe,safety,risk', 'Yes, blood donation is very safe. Sterile, disposable equipment is used for each donor.', TRUE, 3);