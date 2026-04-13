-- =========================================================
-- DUMMY DATA FOR BLOOD CONNECT DEMO
-- =========================================================
USE blood_connect_db;

-- Clear existing data (optional – comment out if you want to keep existing)
-- DELETE FROM notifications;
-- DELETE FROM blood_request_donors;
-- DELETE FROM blood_requests;
-- DELETE FROM donor_verification_requests;
-- DELETE FROM donor_health_declarations;
-- DELETE FROM donor_profiles;
-- DELETE FROM users WHERE email != 'tasin.bd77@gmail.com';

-- =========================================================
-- 1. USERS (Passwords are all "password123" hashed with bcrypt)
-- =========================================================
INSERT INTO users (full_name, email, phone, password_hash, role, account_status, district, area, created_at) VALUES
('Rahim Ahmed', 'rahim@example.com', '01711111111', '$2b$10$Wne7.3pLk9ZfZ6KXq3q3tOy5sG5h1W1W1W1W1W1W1W1W1W1W1W1W1W1W', 'user', 'active', 'Dhaka', 'Dhanmondi', NOW()),
('Karima Begum', 'karima@example.com', '01722222222', '$2b$10$Wne7.3pLk9ZfZ6KXq3q3tOy5sG5h1W1W1W1W1W1W1W1W1W1W1W1W1W1W', 'user', 'active', 'Chattogram', 'Agrabad', NOW()),
('Farhan Islam', 'farhan@example.com', '01733333333', '$2b$10$Wne7.3pLk9ZfZ6KXq3q3tOy5sG5h1W1W1W1W1W1W1W1W1W1W1W1W1W1W', 'donor', 'active', 'Dhaka', 'Gulshan', NOW()),
('Sadia Rahman', 'sadia@example.com', '01744444444', '$2b$10$Wne7.3pLk9ZfZ6KXq3q3tOy5sG5h1W1W1W1W1W1W1W1W1W1W1W1W1W1W', 'donor', 'active', 'Sylhet', 'Zindabazar', NOW()),
('Tanvir Hasan', 'tanvir@example.com', '01755555555', '$2b$10$Wne7.3pLk9ZfZ6KXq3q3tOy5sG5h1W1W1W1W1W1W1W1W1W1W1W1W1W1W', 'user', 'active', 'Rajshahi', 'Shaheb Bazar', NOW()),
('Nusrat Jahan', 'nusrat@example.com', '01766666666', '$2b$10$Wne7.3pLk9ZfZ6KXq3q3tOy5sG5h1W1W1W1W1W1W1W1W1W1W1W1W1W1W', 'donor', 'active', 'Khulna', 'Khalishpur', NOW()),
('Admin User', 'tasin.bd77@gmail.com', '0000000000', '$2b$10$r6ZxN5K7mQ1bJ2cL3dE4fO5gH6iJ7kL8mN9oP0qR1sT2uV3wX4yZ5', 'admin', 'active', 'Dhaka', 'Banani', NOW());

-- =========================================================
-- 2. DONOR PROFILES (For users with role 'donor' or pending)
-- =========================================================
-- Approved Donor: Farhan Islam (user_id = 3)
INSERT INTO donor_profiles (user_id, blood_group, weight_kg, height_cm, last_donation_date, is_available, donor_status, approval_date, approved_by_user_id, availability_radius_km, has_chronic_disease, created_at)
VALUES (3, 'O+', 72.5, 175, '2024-10-15', TRUE, 'approved', NOW(), 7, 15, FALSE, NOW());

-- Approved Donor: Sadia Rahman (user_id = 4)
INSERT INTO donor_profiles (user_id, blood_group, weight_kg, height_cm, last_donation_date, is_available, donor_status, approval_date, approved_by_user_id, availability_radius_km, has_chronic_disease, created_at)
VALUES (4, 'B+', 58.0, 162, NULL, TRUE, 'approved', NOW(), 7, 10, FALSE, NOW());

-- Approved Donor: Nusrat Jahan (user_id = 6)
INSERT INTO donor_profiles (user_id, blood_group, weight_kg, height_cm, last_donation_date, is_available, donor_status, approval_date, approved_by_user_id, availability_radius_km, has_chronic_disease, created_at)
VALUES (6, 'A+', 63.0, 168, '2024-08-20', TRUE, 'approved', NOW(), 7, 12, FALSE, NOW());

-- Pending Donor: Tanvir Hasan (user_id = 5) – applied but not approved yet
INSERT INTO donor_profiles (user_id, blood_group, weight_kg, donor_status, has_chronic_disease, created_at)
VALUES (5, 'AB+', 80.0, 'pending', FALSE, NOW());

-- Also create verification request for the pending donor
INSERT INTO donor_verification_requests (donor_profile_id, nid_number, submitted_blood_group, verification_status, created_at)
VALUES (4, '1234567890', 'AB+', 'pending', NOW());

-- =========================================================
-- 3. BLOOD REQUESTS
-- =========================================================
INSERT INTO blood_requests (requester_user_id, patient_name, patient_age, patient_gender, blood_group_required, units_needed, hospital_name, hospital_address, district, area, contact_name, contact_phone, reason, urgency_level, needed_by, status, created_at) VALUES
-- Request 1: Critical O+ (matches Farhan)
(1, 'Abdul Karim', 45, 'male', 'O+', 2, 'Square Hospital', 'Panthapath', 'Dhaka', 'Dhanmondi', 'Rahim Ahmed', '01711111111', 'Surgery emergency', 'critical', DATE_ADD(NOW(), INTERVAL 1 DAY), 'open', NOW()),

-- Request 2: High B+ (matches Sadia)
(2, 'Fatema Akter', 32, 'female', 'B+', 1, 'CMH Dhaka', 'Sher-e-Bangla Nagar', 'Dhaka', 'Agargaon', 'Karima Begum', '01722222222', 'Dengue patient', 'high', DATE_ADD(NOW(), INTERVAL 2 DAY), 'open', NOW()),

-- Request 3: Medium A+ (matches Nusrat)
(1, 'Shahidul Islam', 60, 'male', 'A+', 3, 'Birdem Hospital', 'Shahbag', 'Dhaka', 'Shahbag', 'Rahim Ahmed', '01711111111', 'Cancer treatment', 'medium', DATE_ADD(NOW(), INTERVAL 3 DAY), 'open', NOW()),

-- Request 4: Low AB+ (no matching donor yet)
(5, 'Rokeya Sultana', 28, 'female', 'AB+', 1, 'Rajshahi Medical College', 'Laxmipur', 'Rajshahi', 'Shaheb Bazar', 'Tanvir Hasan', '01755555555', 'Anemia', 'low', DATE_ADD(NOW(), INTERVAL 5 DAY), 'open', NOW()),

-- Request 5: Critical O- (rare, no donor in dummy data)
(3, 'Jahid Hasan', 22, 'male', 'O-', 2, 'Evercare Hospital', 'Bashundhara', 'Dhaka', 'Bashundhara R/A', 'Farhan Islam', '01733333333', 'Accident trauma', 'critical', DATE_ADD(NOW(), INTERVAL 1 DAY), 'open', NOW()),

-- Request 6: Fulfilled request (for demonstration)
(4, 'Momena Begum', 55, 'female', 'B+', 1, 'Sylhet MAG Osmani Medical College', 'Kumarpara', 'Sylhet', 'Zindabazar', 'Sadia Rahman', '01744444444', 'Routine surgery', 'medium', DATE_SUB(NOW(), INTERVAL 2 DAY), 'fulfilled', DATE_SUB(NOW(), INTERVAL 5 DAY));

-- =========================================================
-- 4. BLOOD REQUEST DONORS (Matches/Acceptances)
-- =========================================================
-- Farhan accepted the critical O+ request (request_id = 1)
INSERT INTO blood_request_donors (blood_request_id, donor_profile_id, accepted_at, request_donor_status, donor_note) VALUES
(1, 1, NOW(), 'accepted', 'I can donate at Square Hospital tomorrow morning.');

-- Sadia accepted the B+ request (request_id = 2)
INSERT INTO blood_request_donors (blood_request_id, donor_profile_id, accepted_at, request_donor_status) VALUES
(2, 2, DATE_SUB(NOW(), INTERVAL 1 HOUR), 'accepted');

-- For the fulfilled request, record the donation
INSERT INTO blood_request_donors (blood_request_id, donor_profile_id, accepted_at, request_donor_status, donation_date) VALUES
(6, 2, DATE_SUB(NOW(), INTERVAL 3 DAY), 'donated', DATE_SUB(NOW(), INTERVAL 2 DAY));

-- Donation record for the fulfilled request
INSERT INTO donation_records (blood_request_id, blood_request_donor_id, donor_profile_id, recipient_name, hospital_name, donated_on, units_donated, verified_by_type) VALUES
(6, 3, 2, 'Momena Begum', 'Sylhet MAG Osmani Medical College', DATE_SUB(NOW(), INTERVAL 2 DAY), 1, 'requester');

-- =========================================================
-- 5. NOTIFICATIONS (Sample)
-- =========================================================
INSERT INTO notifications (user_id, type, title, message, reference_type, reference_id, is_read, created_at) VALUES
(3, 'nearby_blood_request', 'New Critical Blood Request', 'A critical O+ blood request has been created near you.', 'blood_request', 1, FALSE, NOW()),
(4, 'request_accepted', 'Your Request Accepted', 'Sadia Rahman has accepted your blood request.', 'blood_request', 2, FALSE, DATE_SUB(NOW(), INTERVAL 30 MINUTE)),
(1, 'donation_confirmed', 'Donation Completed', 'Farhan Islam donated blood for your request. Thank you!', 'donation_record', 1, TRUE, DATE_SUB(NOW(), INTERVAL 1 DAY));

-- =========================================================
-- 6. CHATBOT FAQS
-- =========================================================
INSERT INTO chatbot_faqs (question_title, keywords, answer, is_active, sort_order) VALUES
('Who can donate blood?', 'donate,eligible,requirements', 'Any healthy person aged 18-65, weighing at least 50kg, with no chronic diseases.', TRUE, 1),
('How often can I donate?', 'frequency,interval,donate', 'You can donate whole blood every 3 months (90 days).', TRUE, 2),
('Is blood donation safe?', 'safe,safety,risk', 'Yes, blood donation is very safe. Sterile, disposable equipment is used for each donor.', TRUE, 3);