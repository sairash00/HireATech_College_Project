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
-- Service aliases (search words customers actually type).
-- "faucet fitting" must find the tap services, "burst pipe" the pipe repair, etc.
-- ---------------------------------------------------------------------------
INSERT INTO service_aliases (service_id, alias) VALUES
  -- Plumbing
  ((SELECT service_id FROM services WHERE service_name = 'Leaking Tap Repair'), 'faucet fitting'),
  ((SELECT service_id FROM services WHERE service_name = 'Leaking Tap Repair'), 'tap fitting'),
  ((SELECT service_id FROM services WHERE service_name = 'Leaking Tap Repair'), 'tap installation'),
  ((SELECT service_id FROM services WHERE service_name = 'Leaking Tap Repair'), 'leaking faucet'),
  ((SELECT service_id FROM services WHERE service_name = 'Leaking Tap Repair'), 'water tap repair'),
  ((SELECT service_id FROM services WHERE service_name = 'Pipe Leak Repair'), 'burst pipe'),
  ((SELECT service_id FROM services WHERE service_name = 'Pipe Leak Repair'), 'pipe burst'),
  ((SELECT service_id FROM services WHERE service_name = 'Pipe Leak Repair'), 'pipe fitting repair'),
  ((SELECT service_id FROM services WHERE service_name = 'Pipe Leak Repair'), 'water pipe leakage'),
  ((SELECT service_id FROM services WHERE service_name = 'Toilet Repair'), 'commode repair'),
  ((SELECT service_id FROM services WHERE service_name = 'Toilet Repair'), 'flush repair'),
  ((SELECT service_id FROM services WHERE service_name = 'Toilet Repair'), 'toilet flush'),
  ((SELECT service_id FROM services WHERE service_name = 'Toilet Repair'), 'seat replacement'),
  ((SELECT s.service_id FROM services s JOIN categories c ON c.category_id = s.category_id
     WHERE s.service_name = 'Water Tank Cleaning' AND c.category_name = 'Plumbing'), 'overhead tank cleaning'),
  ((SELECT s.service_id FROM services s JOIN categories c ON c.category_id = s.category_id
     WHERE s.service_name = 'Water Tank Cleaning' AND c.category_name = 'Plumbing'), 'tank cleaning'),
  ((SELECT s.service_id FROM services s JOIN categories c ON c.category_id = s.category_id
     WHERE s.service_name = 'Water Tank Cleaning' AND c.category_name = 'Plumbing'), 'water tank wash'),
  ((SELECT service_id FROM services WHERE service_name = 'Drain Unclogging'), 'blocked drain'),
  ((SELECT service_id FROM services WHERE service_name = 'Drain Unclogging'), 'drain blockage'),
  ((SELECT service_id FROM services WHERE service_name = 'Drain Unclogging'), 'pipe unclogging'),
  ((SELECT service_id FROM services WHERE service_name = 'Drain Unclogging'), 'sink unclogging'),
  ((SELECT service_id FROM services WHERE service_name = 'Bathroom Fitting Installation'), 'bathroom fixtures'),
  ((SELECT service_id FROM services WHERE service_name = 'Bathroom Fitting Installation'), 'faucet installation'),
  ((SELECT service_id FROM services WHERE service_name = 'Bathroom Fitting Installation'), 'shower installation'),
  ((SELECT service_id FROM services WHERE service_name = 'Bathroom Fitting Installation'), 'tap fitting'),

  -- Electrical
  ((SELECT service_id FROM services WHERE service_name = 'Switch / Socket Repair'), 'plug point repair'),
  ((SELECT service_id FROM services WHERE service_name = 'Switch / Socket Repair'), 'socket repair'),
  ((SELECT service_id FROM services WHERE service_name = 'Switch / Socket Repair'), 'switchboard repair'),
  ((SELECT service_id FROM services WHERE service_name = 'Ceiling Fan Installation'), 'ceiling fan repair'),
  ((SELECT service_id FROM services WHERE service_name = 'Ceiling Fan Installation'), 'fan fitting'),
  ((SELECT service_id FROM services WHERE service_name = 'Ceiling Fan Installation'), 'fan installation'),
  ((SELECT service_id FROM services WHERE service_name = 'Light Fixture Installation'), 'bulb replacement'),
  ((SELECT service_id FROM services WHERE service_name = 'Light Fixture Installation'), 'light installation'),
  ((SELECT service_id FROM services WHERE service_name = 'Light Fixture Installation'), 'tubelight fitting'),
  ((SELECT service_id FROM services WHERE service_name = 'Wiring Repair'), 'cable fault repair'),
  ((SELECT service_id FROM services WHERE service_name = 'Wiring Repair'), 'electrical wiring'),
  ((SELECT service_id FROM services WHERE service_name = 'Wiring Repair'), 'wire repair'),
  ((SELECT service_id FROM services WHERE service_name = 'Inverter / UPS Setup'), 'inverter installation'),
  ((SELECT service_id FROM services WHERE service_name = 'Inverter / UPS Setup'), 'power backup'),
  ((SELECT service_id FROM services WHERE service_name = 'Inverter / UPS Setup'), 'ups installation'),
  ((SELECT service_id FROM services WHERE service_name = 'MCB / Fuse Replacement'), 'breaker repair'),
  ((SELECT service_id FROM services WHERE service_name = 'MCB / Fuse Replacement'), 'fuse replacement'),
  ((SELECT service_id FROM services WHERE service_name = 'MCB / Fuse Replacement'), 'mcb replacement'),

  -- Carpentry
  ((SELECT service_id FROM services WHERE service_name = 'Door Repair'), 'door fixing'),
  ((SELECT service_id FROM services WHERE service_name = 'Door Repair'), 'door hinge repair'),
  ((SELECT service_id FROM services WHERE service_name = 'Door Repair'), 'lock repair'),
  ((SELECT service_id FROM services WHERE service_name = 'Window Repair'), 'glass fitting'),
  ((SELECT service_id FROM services WHERE service_name = 'Window Repair'), 'window fixing'),
  ((SELECT service_id FROM services WHERE service_name = 'Window Repair'), 'window latch repair'),
  ((SELECT service_id FROM services WHERE service_name = 'Furniture Assembly'), 'bed assembly'),
  ((SELECT service_id FROM services WHERE service_name = 'Furniture Assembly'), 'furniture fitting'),
  ((SELECT service_id FROM services WHERE service_name = 'Furniture Assembly'), 'table assembly'),
  ((SELECT service_id FROM services WHERE service_name = 'Shelf Installation'), 'rack installation'),
  ((SELECT service_id FROM services WHERE service_name = 'Shelf Installation'), 'shelf fitting'),
  ((SELECT service_id FROM services WHERE service_name = 'Shelf Installation'), 'wall shelf'),
  ((SELECT service_id FROM services WHERE service_name = 'Lock Installation'), 'door lock fitting'),
  ((SELECT service_id FROM services WHERE service_name = 'Lock Installation'), 'lock fitting'),
  ((SELECT service_id FROM services WHERE service_name = 'Lock Installation'), 'new lock installation'),

  -- Cleaning
  ((SELECT service_id FROM services WHERE service_name = 'Home Deep Cleaning'), 'deep clean'),
  ((SELECT service_id FROM services WHERE service_name = 'Home Deep Cleaning'), 'full cleaning'),
  ((SELECT service_id FROM services WHERE service_name = 'Home Deep Cleaning'), 'house cleaning'),
  ((SELECT service_id FROM services WHERE service_name = 'Kitchen Cleaning'), 'chimney cleaning'),
  ((SELECT service_id FROM services WHERE service_name = 'Kitchen Cleaning'), 'counter cleaning'),
  ((SELECT service_id FROM services WHERE service_name = 'Kitchen Cleaning'), 'kitchen deep clean'),
  ((SELECT service_id FROM services WHERE service_name = 'Bathroom Cleaning'), 'bath clean'),
  ((SELECT service_id FROM services WHERE service_name = 'Bathroom Cleaning'), 'bathroom wash'),
  ((SELECT service_id FROM services WHERE service_name = 'Bathroom Cleaning'), 'tiles cleaning'),
  ((SELECT service_id FROM services WHERE service_name = 'Sofa Cleaning'), 'couch cleaning'),
  ((SELECT service_id FROM services WHERE service_name = 'Sofa Cleaning'), 'sofa wash'),
  ((SELECT service_id FROM services WHERE service_name = 'Sofa Cleaning'), 'upholstery cleaning'),
  ((SELECT s.service_id FROM services s JOIN categories c ON c.category_id = s.category_id
     WHERE s.service_name = 'Water Tank Cleaning' AND c.category_name = 'Cleaning'), 'tank scrubbing'),

  -- Appliance Repair
  ((SELECT service_id FROM services WHERE service_name = 'Refrigerator Repair'), 'cold storage repair'),
  ((SELECT service_id FROM services WHERE service_name = 'Refrigerator Repair'), 'fridge repair'),
  ((SELECT service_id FROM services WHERE service_name = 'Refrigerator Repair'), 'refrigerator servicing'),
  ((SELECT service_id FROM services WHERE service_name = 'Washing Machine Repair'), 'machine washing repair'),
  ((SELECT service_id FROM services WHERE service_name = 'Washing Machine Repair'), 'washer repair'),
  ((SELECT service_id FROM services WHERE service_name = 'Washing Machine Repair'), 'washing machine servicing'),
  ((SELECT service_id FROM services WHERE service_name = 'Microwave Repair'), 'microwave oven repair'),
  ((SELECT service_id FROM services WHERE service_name = 'Microwave Repair'), 'oven heating repair'),
  ((SELECT service_id FROM services WHERE service_name = 'Television Repair'), 'screen repair'),
  ((SELECT service_id FROM services WHERE service_name = 'Television Repair'), 'television servicing'),
  ((SELECT service_id FROM services WHERE service_name = 'Television Repair'), 'tv repair'),
  ((SELECT service_id FROM services WHERE service_name = 'Water Pump Repair'), 'motor pump repair'),
  ((SELECT service_id FROM services WHERE service_name = 'Water Pump Repair'), 'pump repair'),
  ((SELECT service_id FROM services WHERE service_name = 'Water Pump Repair'), 'water pump servicing'),

  -- Painting
  ((SELECT service_id FROM services WHERE service_name = 'Interior Wall Painting'), 'indoor painting'),
  ((SELECT service_id FROM services WHERE service_name = 'Interior Wall Painting'), 'inside wall paint'),
  ((SELECT service_id FROM services WHERE service_name = 'Interior Wall Painting'), 'room painting'),
  ((SELECT service_id FROM services WHERE service_name = 'Exterior Painting'), 'outdoor wall paint'),
  ((SELECT service_id FROM services WHERE service_name = 'Exterior Painting'), 'outside painting'),
  ((SELECT service_id FROM services WHERE service_name = 'Wall Putty Work'), 'wall preparation'),
  ((SELECT service_id FROM services WHERE service_name = 'Wall Putty Work'), 'wall putty'),
  ((SELECT service_id FROM services WHERE service_name = 'Wall Putty Work'), 'putty work'),
  ((SELECT service_id FROM services WHERE service_name = 'Wood Polish / Varnish'), 'furniture polishing'),
  ((SELECT service_id FROM services WHERE service_name = 'Wood Polish / Varnish'), 'varnish work'),
  ((SELECT service_id FROM services WHERE service_name = 'Wood Polish / Varnish'), 'wood polish');

-- ---------------------------------------------------------------------------
-- Demo accounts + sample technician offering
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  v_admin_id  INTEGER;
  v_tech_id   INTEGER;
  v_cust_id   INTEGER;
BEGIN
  INSERT INTO users (full_name, email, phone, landmark, password_hash, role, area_id, email_verified_at)
  VALUES ('Platform Admin', 'admin@hireatech.local', '9800000001', 'Birtamod Bazar office',
          '$2b$10$FFczJ9Iv6TK0WDfv2Ov5uepjRmGBjbYeI0wS2o7VXhVoxOCIbHi12',
          'admin', (SELECT area_id FROM areas WHERE area_name = 'Birtamod Bazar'), now())
  RETURNING user_id INTO v_admin_id;

  INSERT INTO users (full_name, email, phone, landmark, password_hash, role, area_id, email_verified_at)
  VALUES ('Ram Bahadur', 'tech@hireatech.local', '9800000002', 'Near Birtamod Chowk bus stop',
          '$2b$10$vbsxc9oSvWMHyInFDgUjLeXXXdHaMMt57jktzVjD2x6K9GJmv.nZO',
          'technician', (SELECT area_id FROM areas WHERE area_name = 'Birtamod Chowk'), now())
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

  INSERT INTO users (full_name, email, phone, landmark, password_hash, role, area_id, email_verified_at)
  VALUES ('Sita Sharma', 'customer@hireatech.local', '9800000003',
          'Opposite Birtamod Durbar, blue two-storey house',
          '$2b$10$oZvU8g0AJHEY0roI6LKG.uvm5et7DIq5agTWGS9ZOb2Py09YjqVsq',
          'customer', (SELECT area_id FROM areas WHERE area_name = 'Birtamod Bazar'), now())
  RETURNING user_id INTO v_cust_id;

  RAISE NOTICE 'Seeded admin=%, technician=%, customer=%', v_admin_id, v_tech_id, v_cust_id;
END $$;

COMMIT;
