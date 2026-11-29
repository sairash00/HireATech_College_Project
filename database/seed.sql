-- =============================================================================
-- HireATech — seed data
-- Run AFTER schema.sql: psql -U postgres -d hireatech -f database/seed.sql
-- Demo passwords (change before any real use):
--   admin@hireatech.local      / Admin@123
--   tech@hireatech.local       / Tech@123
--   customer@hireatech.local   / Customer@123
-- =============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- Platform settings
-- ---------------------------------------------------------------------------
INSERT INTO platform_settings (setting_key, setting_value, description) VALUES
  ('booking_response_timeout_minutes', '120',
   'Minutes a technician has to accept/reject a pending booking request');

-- ---------------------------------------------------------------------------
-- Areas (fixed Birtamod locality list — finalize with the team)
-- ---------------------------------------------------------------------------
INSERT INTO areas (area_name) VALUES
  ('Birtamod Bazar'),
  ('Birtamod Chowk'),
  ('Anarmani'),
  ('Sanischare'),
  ('Charpane'),
  ('Ghailadubba'),
  ('Surunga'),
  ('Duhagadhi'),
  ('Jalthal'),
  ('Maidane');

-- ---------------------------------------------------------------------------
-- Categories
-- ---------------------------------------------------------------------------
INSERT INTO categories (category_name, description) VALUES
  ('Plumbing',        'Pipes, taps, tanks, drainage and water fittings'),
  ('Electrical',      'Wiring, switches, fans, lights and electrical repairs'),
  ('Carpentry',       'Furniture repair, doors, windows and woodwork'),
  ('Cleaning',        'Home, kitchen, bathroom and deep cleaning'),
  ('Appliance Repair','Repair of household appliances'),
  ('Painting',        'Interior and exterior painting work');

-- ---------------------------------------------------------------------------
-- Predefined services (technicians may only pick from this catalog)
-- ---------------------------------------------------------------------------
INSERT INTO services (category_id, service_name, description) VALUES
  ((SELECT category_id FROM categories WHERE category_name = 'Plumbing'), 'Leaking Tap Repair', 'Fix or replace leaking taps and valves'),
  ((SELECT category_id FROM categories WHERE category_name = 'Plumbing'), 'Pipe Leak Repair', 'Repair burst or leaking water pipes'),
  ((SELECT category_id FROM categories WHERE category_name = 'Plumbing'), 'Toilet Repair', 'Flush, tank and seat repairs'),
  ((SELECT category_id FROM categories WHERE category_name = 'Plumbing'), 'Water Tank Cleaning', 'Drain and clean overhead/underground tanks'),
  ((SELECT category_id FROM categories WHERE category_name = 'Plumbing'), 'Drain Unclogging', 'Clear blocked sinks and drains'),
  ((SELECT category_id FROM categories WHERE category_name = 'Plumbing'), 'Bathroom Fitting Installation', 'Install taps, showers and fittings'),

  ((SELECT category_id FROM categories WHERE category_name = 'Electrical'), 'Switch / Socket Repair', 'Replace faulty switches and sockets'),
  ((SELECT category_id FROM categories WHERE category_name = 'Electrical'), 'Ceiling Fan Installation', 'Install or repair ceiling fans'),
  ((SELECT category_id FROM categories WHERE category_name = 'Electrical'), 'Light Fixture Installation', 'Install tube lights, bulbs and fixtures'),
  ((SELECT category_id FROM categories WHERE category_name = 'Electrical'), 'Wiring Repair', 'Diagnose and repair faulty wiring'),
  ((SELECT category_id FROM categories WHERE category_name = 'Electrical'), 'Inverter / UPS Setup', 'Install and service inverters'),
  ((SELECT category_id FROM categories WHERE category_name = 'Electrical'), 'MCB / Fuse Replacement', 'Replace tripped or damaged breakers'),

  ((SELECT category_id FROM categories WHERE category_name = 'Carpentry'), 'Door Repair', 'Hinge, lock and alignment repairs'),
  ((SELECT category_id FROM categories WHERE category_name = 'Carpentry'), 'Window Repair', 'Glass, frame and latch repairs'),
  ((SELECT category_id FROM categories WHERE category_name = 'Carpentry'), 'Furniture Assembly', 'Assemble beds, tables and wardrobes'),
  ((SELECT category_id FROM categories WHERE category_name = 'Carpentry'), 'Shelf Installation', 'Wall shelves and cabinets'),
  ((SELECT category_id FROM categories WHERE category_name = 'Carpentry'), 'Lock Installation', 'Fit new door and drawer locks'),

  ((SELECT category_id FROM categories WHERE category_name = 'Cleaning'), 'Home Deep Cleaning', 'Full-house deep clean'),
  ((SELECT category_id FROM categories WHERE category_name = 'Cleaning'), 'Kitchen Cleaning', 'Degrease counters, chimney and cabinets'),
  ((SELECT category_id FROM categories WHERE category_name = 'Cleaning'), 'Bathroom Cleaning', 'Tiles, fittings and stain removal'),
  ((SELECT category_id FROM categories WHERE category_name = 'Cleaning'), 'Sofa Cleaning', 'Upholstery vacuum and shampoo'),
  ((SELECT category_id FROM categories WHERE category_name = 'Cleaning'), 'Water Tank Cleaning', 'Tank drain, scrub and disinfect'),

  ((SELECT category_id FROM categories WHERE category_name = 'Appliance Repair'), 'Refrigerator Repair', 'Cooling, compressor and thermostat issues'),
  ((SELECT category_id FROM categories WHERE category_name = 'Appliance Repair'), 'Washing Machine Repair', 'Drum, motor and drainage issues'),
  ((SELECT category_id FROM categories WHERE category_name = 'Appliance Repair'), 'Microwave Repair', 'Heating and control panel faults'),
  ((SELECT category_id FROM categories WHERE category_name = 'Appliance Repair'), 'Television Repair', 'Display, sound and power faults'),
  ((SELECT category_id FROM categories WHERE category_name = 'Appliance Repair'), 'Water Pump Repair', 'Motor and pressure switch repair'),

  ((SELECT category_id FROM categories WHERE category_name = 'Painting'), 'Interior Wall Painting', 'Single or multi-room interior paint'),
  ((SELECT category_id FROM categories WHERE category_name = 'Painting'), 'Exterior Painting', 'Outer walls and boundary walls'),
  ((SELECT category_id FROM categories WHERE category_name = 'Painting'), 'Wall Putty Work', 'Surface preparation and putty'),
  ((SELECT category_id FROM categories WHERE category_name = 'Painting'), 'Wood Polish / Varnish', 'Furniture and door polishing');

-- ---------------------------------------------------------------------------
-- Demo accounts + sample technician offering
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  v_admin_id  INTEGER;
  v_tech_id   INTEGER;
  v_cust_id   INTEGER;
BEGIN
  INSERT INTO users (full_name, email, phone, password_hash, role, area_id)
  VALUES ('Platform Admin', 'admin@hireatech.local', '9800000001',
          '$2b$10$FFczJ9Iv6TK0WDfv2Ov5uepjRmGBjbYeI0wS2o7VXhVoxOCIbHi12',
          'admin', (SELECT area_id FROM areas WHERE area_name = 'Birtamod Bazar'))
  RETURNING user_id INTO v_admin_id;

  INSERT INTO users (full_name, email, phone, password_hash, role, area_id)
  VALUES ('Ram Bahadur', 'tech@hireatech.local', '9800000002',
          '$2b$10$vbsxc9oSvWMHyInFDgUjLeXXXdHaMMt57jktzVjD2x6K9GJmv.nZO',
          'technician', (SELECT area_id FROM areas WHERE area_name = 'Birtamod Chowk'))
  RETURNING user_id INTO v_tech_id;

  INSERT INTO technician_profiles
    (technician_id, bio, visit_charge, approval_status, approved_by, approved_at)
  VALUES
    (v_tech_id, 'Plumber and electrician with 8 years of experience in Birtamod.',
     200.00, 'approved', v_admin_id, now());

  INSERT INTO technician_categories (technician_id, category_id) VALUES
    (v_tech_id, (SELECT category_id FROM categories WHERE category_name = 'Plumbing')),
    (v_tech_id, (SELECT category_id FROM categories WHERE category_name = 'Electrical'));

  INSERT INTO technician_services (technician_id, service_id, price) VALUES
    (v_tech_id, (SELECT service_id FROM services WHERE service_name = 'Leaking Tap Repair'), 500.00),
    (v_tech_id, (SELECT service_id FROM services WHERE service_name = 'Pipe Leak Repair'), 800.00),
    (v_tech_id, (SELECT service_id FROM services WHERE service_name = 'Toilet Repair'), 900.00),
    (v_tech_id, (SELECT service_id FROM services WHERE service_name = 'Switch / Socket Repair'), 400.00),
    (v_tech_id, (SELECT service_id FROM services WHERE service_name = 'Ceiling Fan Installation'), 700.00);

  INSERT INTO technician_schedules (technician_id, day_of_week, slot, is_available)
  SELECT v_tech_id, d, s.slot, TRUE
    FROM generate_series(1, 6) AS d
   CROSS JOIN (VALUES ('morning'), ('noon'), ('evening')) AS s(slot);

  INSERT INTO users (full_name, email, phone, password_hash, role, area_id)
  VALUES ('Sita Sharma', 'customer@hireatech.local', '9800000003',
          '$2b$10$oZvU8g0AJHEY0roI6LKG.uvm5et7DIq5agTWGS9ZOb2Py09YjqVsq',
          'customer', (SELECT area_id FROM areas WHERE area_name = 'Birtamod Bazar'))
  RETURNING user_id INTO v_cust_id;

  RAISE NOTICE 'Seeded admin=%, technician=%, customer=%', v_admin_id, v_tech_id, v_cust_id;
END $$;

COMMIT;
