USE society_management;

-- Society Settings
INSERT INTO society_settings (setting_key, setting_value) VALUES
("society_name", "Sunrise Heights Co-operative Housing Society"),
("society_address", "Plot No. 42, Sector 15, Navi Mumbai, Maharashtra - 400703"),
("society_phone", "+91-22-4567-8901"),
("society_email", "admin@sunriseheights.in"),
("maintenance_amount", "3500"),
("penalty_amount", "200"),
("penalty_after_days", "15"),
("society_registration_number", "MH/MUM/HSG/2010/1234");

-- Admin user (password: Admin@123)
INSERT INTO users (name, email, password, role, phone) VALUES
("Admin User", "admin@sunriseheights.in", "$2y$10$9MeQ3TQQUBhPcahLZZ7LPe7cDg1hHIwG/7ju/ExJangFOqf9NATzO", "admin", "9876543210"),
("Rajesh Kumar", "rajesh.kumar@email.com", "$2y$10$9MeQ3TQQUBhPcahLZZ7LPe7cDg1hHIwG/7ju/ExJangFOqf9NATzO", "resident", "9812345678"),
("Priya Sharma", "priya.sharma@email.com", "$2y$10$9MeQ3TQQUBhPcahLZZ7LPe7cDg1hHIwG/7ju/ExJangFOqf9NATzO", "resident", "9823456789"),
("Amit Singh", "amit.singh@email.com", "$2y$10$9MeQ3TQQUBhPcahLZZ7LPe7cDg1hHIwG/7ju/ExJangFOqf9NATzO", "resident", "9834567890"),
("Sunita Patel", "sunita.patel@email.com", "$2y$10$9MeQ3TQQUBhPcahLZZ7LPe7cDg1hHIwG/7ju/ExJangFOqf9NATzO", "resident", "9845678901"),
("Vikram Mehta", "vikram.mehta@email.com", "$2y$10$9MeQ3TQQUBhPcahLZZ7LPe7cDg1hHIwG/7ju/ExJangFOqf9NATzO", "resident", "9856789012"),
("Kavita Joshi", "kavita.joshi@email.com", "$2y$10$9MeQ3TQQUBhPcahLZZ7LPe7cDg1hHIwG/7ju/ExJangFOqf9NATzO", "resident", "9867890123"),
("Ravi Guard", "ravi.guard@sunriseheights.in", "$2y$10$9MeQ3TQQUBhPcahLZZ7LPe7cDg1hHIwG/7ju/ExJangFOqf9NATzO", "security", "9878901234"),
("Mohan Guard", "mohan.guard@sunriseheights.in", "$2y$10$9MeQ3TQQUBhPcahLZZ7LPe7cDg1hHIwG/7ju/ExJangFOqf9NATzO", "security", "9889012345");

-- Buildings
INSERT INTO buildings (name, total_floors, description) VALUES
("A Wing", 10, "Main residential block with 10 floors"),
("B Wing", 10, "Second residential block with 10 floors"),
("C Wing", 8, "Premium residential block with 8 floors");

-- Flats (A Wing - floors 1-10, 4 flats each)
INSERT INTO flats (building_id, wing, flat_number, floor, flat_type, area_sqft, status, has_parking, parking_number) VALUES
(1, "A", "A-101", 1, "2BHK", 950.00, "occupied", 1, "P-A101"),
(1, "A", "A-102", 1, "3BHK", 1250.00, "occupied", 1, "P-A102"),
(1, "A", "A-103", 1, "2BHK", 950.00, "occupied", 0, NULL),
(1, "A", "A-104", 1, "1BHK", 650.00, "vacant", 0, NULL),
(1, "A", "A-201", 2, "2BHK", 950.00, "occupied", 1, "P-A201"),
(1, "A", "A-202", 2, "3BHK", 1250.00, "vacant", 1, "P-A202"),
(1, "A", "A-203", 2, "2BHK", 950.00, "occupied", 0, NULL),
(1, "A", "A-204", 2, "1BHK", 650.00, "occupied", 0, NULL),
(1, "A", "A-301", 3, "2BHK", 950.00, "occupied", 1, "P-A301"),
(1, "A", "A-302", 3, "3BHK", 1250.00, "occupied", 1, "P-A302"),
-- B Wing
(2, "B", "B-101", 1, "2BHK", 1000.00, "occupied", 1, "P-B101"),
(2, "B", "B-102", 1, "3BHK", 1300.00, "occupied", 1, "P-B102"),
(2, "B", "B-103", 1, "2BHK", 1000.00, "vacant", 0, NULL),
(2, "B", "B-104", 1, "4BHK", 1600.00, "occupied", 1, "P-B104"),
(2, "B", "B-201", 2, "2BHK", 1000.00, "occupied", 1, "P-B201"),
(2, "B", "B-202", 2, "3BHK", 1300.00, "occupied", 0, NULL),
-- C Wing
(3, "C", "C-101", 1, "3BHK", 1400.00, "occupied", 1, "P-C101"),
(3, "C", "C-102", 1, "Penthouse", 2200.00, "occupied", 1, "P-C102"),
(3, "C", "C-103", 1, "2BHK", 1100.00, "vacant", 0, NULL),
(3, "C", "C-104", 1, "3BHK", 1400.00, "occupied", 1, "P-C104");

-- Residents
INSERT INTO residents (user_id, flat_id, name, email, phone, gender, resident_type, occupation, move_in_date, emergency_contact_name, emergency_contact_phone) VALUES
(2, 1, "Rajesh Kumar", "rajesh.kumar@email.com", "9812345678", "male", "owner", "Software Engineer", "2020-03-15", "Meena Kumar", "9800001111"),
(3, 2, "Priya Sharma", "priya.sharma@email.com", "9823456789", "female", "owner", "Doctor", "2019-07-01", "Suresh Sharma", "9800002222"),
(4, 5, "Amit Singh", "amit.singh@email.com", "9834567890", "male", "tenant", "Business Owner", "2021-01-10", "Neha Singh", "9800003333"),
(5, 9, "Sunita Patel", "sunita.patel@email.com", "9845678901", "female", "owner", "Teacher", "2018-11-20", "Govind Patel", "9800004444"),
(6, 11, "Vikram Mehta", "vikram.mehta@email.com", "9856789012", "male", "owner", "Chartered Accountant", "2020-05-01", "Rita Mehta", "9800005555"),
(7, 17, "Kavita Joshi", "kavita.joshi@email.com", "9867890123", "female", "owner", "Architect", "2021-08-15", "Ramesh Joshi", "9800006666");

-- Family Members
INSERT INTO family_members (resident_id, name, relation, gender, date_of_birth) VALUES
(1, "Meena Kumar", "Spouse", "female", "1985-06-20"),
(1, "Rohan Kumar", "Son", "male", "2010-03-15"),
(2, "Dr. Alok Sharma", "Spouse", "male", "1980-12-10"),
(2, "Ananya Sharma", "Daughter", "female", "2012-08-05"),
(3, "Neha Singh", "Spouse", "female", "1990-04-18"),
(4, "Kiran Patel", "Spouse", "male", "1982-09-30"),
(4, "Pooja Patel", "Daughter", "female", "2008-01-22"),
(5, "Rita Mehta", "Spouse", "female", "1988-07-14");

-- Staff
INSERT INTO staff (user_id, name, email, phone, role, department, salary, join_date) VALUES
(8, "Ravi Gupta", "ravi.guard@sunriseheights.in", "9878901234", "Security Guard", "Security", 15000.00, "2022-01-01"),
(9, "Mohan Sharma", "mohan.guard@sunriseheights.in", "9889012345", "Security Guard", "Security", 15000.00, "2022-06-01"),
(NULL, "Ramesh Electrician", NULL, "9890123456", "Electrician", "Maintenance", 18000.00, "2021-03-15"),
(NULL, "Suresh Plumber", NULL, "9901234567", "Plumber", "Maintenance", 16000.00, "2021-06-01"),
(NULL, "Geeta Sweeper", NULL, "9912345678", "Housekeeping", "Cleanliness", 12000.00, "2020-09-01");

-- Maintenance Bills (current month - October 2026)
INSERT INTO maintenance_bills (flat_id, bill_month, bill_year, base_amount, penalty_amount, total_amount, paid_amount, due_date, status, generated_by) VALUES
(1, 10, 2026, 3500.00, 0.00, 3500.00, 3500.00, "2026-10-15", "paid", 1),
(2, 10, 2026, 3500.00, 0.00, 3500.00, 0.00, "2026-10-15", "unpaid", 1),
(3, 10, 2026, 3500.00, 0.00, 3500.00, 1500.00, "2026-10-15", "partial", 1),
(5, 10, 2026, 3500.00, 0.00, 3500.00, 3500.00, "2026-10-15", "paid", 1),
(7, 10, 2026, 3500.00, 200.00, 3700.00, 0.00, "2026-10-15", "overdue", 1),
(8, 10, 2026, 3500.00, 0.00, 3500.00, 0.00, "2026-10-15", "unpaid", 1),
(9, 10, 2026, 3500.00, 0.00, 3500.00, 3500.00, "2026-10-15", "paid", 1),
(11, 10, 2026, 3500.00, 0.00, 3500.00, 0.00, "2026-10-15", "unpaid", 1),
(12, 10, 2026, 3500.00, 0.00, 3500.00, 3500.00, "2026-10-15", "paid", 1),
(14, 10, 2026, 3500.00, 0.00, 3500.00, 3500.00, "2026-10-15", "paid", 1),
(17, 10, 2026, 3500.00, 0.00, 3500.00, 0.00, "2026-10-15", "unpaid", 1),
(18, 10, 2026, 3500.00, 0.00, 3500.00, 3500.00, "2026-10-15", "paid", 1);

-- Previous month bills (September 2026)
INSERT INTO maintenance_bills (flat_id, bill_month, bill_year, base_amount, penalty_amount, total_amount, paid_amount, due_date, status, generated_by) VALUES
(1, 9, 2026, 3500.00, 0.00, 3500.00, 3500.00, "2026-09-15", "paid", 1),
(2, 9, 2026, 3500.00, 0.00, 3500.00, 3500.00, "2026-09-15", "paid", 1),
(5, 9, 2026, 3500.00, 0.00, 3500.00, 3500.00, "2026-09-15", "paid", 1),
(9, 9, 2026, 3500.00, 0.00, 3500.00, 3500.00, "2026-09-15", "paid", 1),
(11, 9, 2026, 3500.00, 0.00, 3500.00, 3500.00, "2026-09-15", "paid", 1);

-- Payments
INSERT INTO maintenance_payments (bill_id, receipt_number, amount, payment_method, payment_date, transaction_reference, recorded_by) VALUES
(1, "RCP-2026-0001", 3500.00, "upi", "2026-10-05", "UPI2026100501234", 1),
(4, "RCP-2026-0002", 3500.00, "bank_transfer", "2026-10-07", "NEFT20261007ABC", 1),
(7, "RCP-2026-0003", 3500.00, "cash", "2026-10-03", NULL, 1),
(9, "RCP-2026-0004", 3500.00, "upi", "2026-10-08", "UPI2026100802345", 1),
(10, "RCP-2026-0005", 3500.00, "cheque", "2026-10-10", "CHQ-001234", 1),
(11, "RCP-2026-0006", 3500.00, "cash", "2026-10-02", NULL, 1);

-- Complaints
INSERT INTO complaints (resident_id, flat_id, category, subject, description, location, priority, status, assigned_to) VALUES
(1, 1, "plumbing", "Water leakage in bathroom", "There is a constant water leakage from the pipe under the bathroom sink. It has been going on for 3 days and causing water waste.", "Flat A-101, Bathroom", "high", "in_progress", 4),
(2, 2, "electrical", "Frequent power fluctuations", "We are experiencing frequent power fluctuations especially during evening hours. Several appliances have been damaged.", "Flat A-102, Living Room", "urgent", "pending", NULL),
(3, 5, "lift", "Lift making noise", "The elevator in A Wing is making a grinding noise when ascending to floors above 5. Safety concern for residents.", "A Wing Elevator", "high", "pending", NULL),
(4, 9, "cleaning", "Common area not cleaned", "The staircase and lobby on 3rd floor have not been cleaned for the past week. Very unhygienic condition.", "3rd Floor Lobby", "medium", "resolved", 5),
(5, 11, "security", "Unauthorized person in parking", "Found an unknown vehicle parked in my designated parking space P-B101 for the last 2 days.", "B Wing Parking", "medium", "pending", NULL),
(6, 17, "other", "Request for additional parking space", "As my family has two cars now, I would like to request an additional parking space in C Wing.", "C Wing", "low", "pending", NULL);

-- Complaint Updates
INSERT INTO complaint_updates (complaint_id, updated_by, status, note) VALUES
(1, 1, "in_progress", "Assigned to plumber Suresh. Work to begin tomorrow morning."),
(4, 1, "in_progress", "Assigned to housekeeping staff Geeta."),
(4, 1, "resolved", "Area cleaned thoroughly. Will maintain regular schedule going forward.");

-- Notices
INSERT INTO notices (title, content, priority, publish_date, expiry_date, is_published, created_by) VALUES
("Society General Meeting - October 2026", "Dear Residents,\n\nThis is to inform all residents that the Annual General Meeting (AGM) of Sunrise Heights Co-operative Housing Society will be held on October 25, 2026 at 6:00 PM in the Community Hall.\n\nAgenda:\n1. Review of Annual Accounts\n2. Election of Committee Members\n3. Maintenance Charges for 2027\n4. Any Other Business\n\nAll residents are requested to attend.\n\nThank you,\nManagement Committee", "urgent", "2026-10-10", "2026-10-25", 1, 1),
("Diwali Celebration Event", "Dear Residents,\n\nWe are delighted to announce the Diwali Celebration on November 1, 2026 at 7:00 PM in the Society Garden.\n\nActivities planned:\n- Rangoli Competition\n- Cultural Performances\n- Fireworks Display\n- Snacks and Sweets\n\nKindly participate and make it a grand celebration!", "high", "2026-10-12", "2026-11-01", 1, 1),
("Water Supply Interruption Notice", "Dear Residents,\n\nPlease be informed that water supply will be interrupted on October 20, 2026 from 10:00 AM to 4:00 PM due to maintenance work on the main supply line.\n\nKindly store sufficient water for your needs.\n\nApologies for the inconvenience.", "high", "2026-10-15", "2026-10-20", 1, 1),
("Parking Rules Reminder", "Dear Residents,\n\nWe remind all residents to follow parking rules:\n1. Park only in your designated parking spots\n2. Do not double park\n3. Visitor parking is for registered visitors only\n4. Keep emergency lanes clear at all times\n\nViolators may have their vehicles towed.", "normal", "2026-10-01", "2026-12-31", 1, 1);

-- Events
INSERT INTO events (title, description, event_date, event_time, location, event_type, created_by) VALUES
("Annual General Meeting 2026", "Annual General Meeting for all residents to discuss society matters and elect committee members for 2027.", "2026-10-25", "18:00:00", "Community Hall, Ground Floor", "meeting", 1),
("Diwali Celebration", "Annual Diwali celebration with cultural programs, rangoli competition and fireworks.", "2026-11-01", "19:00:00", "Society Garden", "festival", 1),
("Water Tank Cleaning", "Scheduled cleaning and maintenance of the overhead water tank. Water supply will be interrupted from 10 AM to 4 PM.", "2026-10-20", "10:00:00", "Terrace - Water Tank Area", "maintenance", 1),
("Children Sports Day", "Annual sports event for children of the society. Various games and activities planned.", "2026-11-15", "09:00:00", "Society Playground", "sports", 1),
("Committee Meeting - November", "Monthly committee meeting to review pending issues and plan upcoming activities.", "2026-11-05", "07:00:00", "Committee Room, Ground Floor", "meeting", 1);

-- Visitors
INSERT INTO visitors (name, mobile, purpose, flat_id, vehicle_number, expected_arrival, expected_by) VALUES
("Ramesh Delivery", "9990001111", "Package Delivery", 2, NULL, "2026-10-15 14:00:00", 2),
("Sanjay Electrician", "9990002222", "Electrical Repair Work", 14, NULL, "2026-10-16 10:00:00", NULL),
("Anita Guest", "9990003333", "Personal Visit", 1, "MH-04-AB-1234", NULL, 1);

-- Visitor Logs
INSERT INTO visitor_logs (visitor_id, check_in_time, check_out_time, guard_id, notes) VALUES
(3, "2026-10-15 11:30:00", "2026-10-15 13:00:00", 8, "Guest of Rajesh Kumar, A-101");

-- Notifications
INSERT INTO notifications (user_id, title, message, type, reference_id, is_read) VALUES
(2, "Maintenance Bill Generated", "Your maintenance bill for October 2026 of Rs. 3,500 has been generated. Due date: October 15, 2026.", "bill", 1, 1),
(2, "Payment Confirmed", "Your maintenance payment of Rs. 3,500 for October 2026 has been recorded. Receipt No: RCP-2026-0001.", "payment", 1, 0),
(3, "New Notice Published", "A new notice has been published: Society General Meeting - October 2026.", "notice", 1, 0),
(4, "Complaint Update", "Your complaint about Water leakage has been updated to In Progress.", "complaint", 1, 0),
(1, "New Complaint Received", "A new urgent complaint has been submitted by Priya Sharma (A-102) regarding Frequent power fluctuations.", "complaint", 2, 0),
(1, "Visitor Check-in", "Visitor Anita Guest has checked into the society to visit Flat A-101.", "visitor", 1, 1);

-- Sample Domestic Help
INSERT IGNORE INTO domestic_help (name, phone, category, flat_id, pass_code, is_inside) VALUES
("Sunita Bai", "9820112233", "maid", 1, "DH-1001", 0),
("Ramesh Cook", "9820445566", "cook", 2, "DH-1002", 1),
("Manoj Driver", "9820778899", "driver", 5, "DH-1003", 0);

-- Sample Parcels
INSERT IGNORE INTO parcels (flat_id, courier_name, tracking_number, description, status, logged_by) VALUES
(1, "Amazon", "AMZ-998877", "Medium cardboard box", "at_gate", 8),
(2, "BlueDart", "BD-445566", "Envelope", "collected", 8);

-- Sample Expenses
INSERT IGNORE INTO expenses (title, category, vendor_name, amount, expense_date, payment_method, reference_number, recorded_by) VALUES
("Common Area Electricity Bill", "electricity", "MSEDCL", 24500.00, CURDATE() - INTERVAL 10 DAY, "bank_transfer", "NEFT-88421", 1),
("Lift Quarterly AMC", "lift_amc", "Otis Elevators", 18000.00, CURDATE() - INTERVAL 5 DAY, "cheque", "CHQ-1042", 1),
("Security Agency Monthly Invoice", "security", "Shield Security Services", 32000.00, CURDATE() - INTERVAL 2 DAY, "bank_transfer", "NEFT-88902", 1);

-- Sample Amenities
INSERT IGNORE INTO amenities (name, description, capacity, booking_fee, open_time, close_time) VALUES
("Clubhouse Banquet Hall", "Air-conditioned hall for birthday parties & society gatherings", 80, 2500.00, "08:00:00", "23:00:00"),
("Badminton Court", "Indoor synthetic court with floodlights", 4, 0.00, "06:00:00", "21:00:00"),
("Guest Suite 1", "Furnished AC suite for visiting family members", 3, 1200.00, "00:00:00", "23:59:00");

-- Sample Polls
INSERT IGNORE INTO polls (id, title, description, expires_at, is_active, created_by) VALUES
(1, "Install Rooftop Solar Panels for Common Areas?", "Estimated cost Rs. 4.5 Lakhs from reserve fund, saving Rs. 18,000/month on electricity.", DATE_ADD(CURDATE(), INTERVAL 15 DAY), 1, 1);
INSERT IGNORE INTO poll_options (poll_id, option_text) VALUES
(1, "Yes, approve installation"),
(1, "No, defer to next AGM"),
(1, "Need more vendor quotes");

-- Sample Vehicles
INSERT IGNORE INTO vehicles (flat_id, resident_id, vehicle_number, vehicle_type, model, color, sticker_number) VALUES
(1, 1, "MH-43-AB-1234", "four_wheeler", "Hyundai Creta", "White", "STK-A101"),
(1, 1, "MH-43-CD-5678", "two_wheeler", "Honda Activa", "Grey", "STK-A101-2"),
(2, 2, "MH-43-XY-9012", "ev", "Tata Nexon EV", "Blue", "STK-A102");

-- Sample Service Vendors
INSERT IGNORE INTO service_vendors (name, category, phone, description, is_verified) VALUES
("Raju Plumbing Works", "Plumber", "9811223344", "24x7 pipe leaks, tap & bathroom fittings", 1),
("Suresh Electricals", "Electrician", "9822334455", "MCB, inverter, fan & wiring repairs", 1),
("FreshMilk Dairy", "Daily Needs", "9833445566", "Morning milk & paneer delivery (6 AM - 8 AM)", 1),
("JioFiber Local Support", "Internet", "9844556677", "Broadband installation & fiber support", 1);

-- Sample Classifieds
INSERT IGNORE INTO classifieds (resident_id, flat_id, type, title, description, price, contact_phone) VALUES
(1, 1, "sell", "Solid Wood 4-Seater Dining Table", "Mint condition teakwood dining table with 4 chairs.", 12000.00, "9812345678"),
(2, 2, "wanted", "Looking for Covered Car Parking Slot", "Need an extra covered parking slot in A Wing for 6 months.", 2000.00, "9823456789");
