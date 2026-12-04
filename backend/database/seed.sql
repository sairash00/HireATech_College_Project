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
  ('Plumbing',           'Pipes, taps, tanks, drainage and water fittings'),
  ('Electrical',         'Wiring, switches, fans, lights and electrical repairs'),
  ('Carpentry',          'Furniture repair, doors, windows and woodwork'),
  ('Cleaning',           'Home, kitchen, bathroom and deep cleaning'),
  ('Appliance Repair',   'Repair of household appliances'),
  ('Painting',           'Interior and exterior painting work'),
  ('AC & Cooling',       'Air-conditioner installation, servicing and gas refills'),
  ('Pest Control',       'Termites, cockroaches, mosquitoes and rodent control'),
  ('Masonry & Tiling',   'Brickwork, plastering, tiling and floor repairs'),
  ('Welding & Metalwork','Gates, railings, window grills and metal fabrication'),
  ('Gardening & Yard Work','Lawn care, pruning, hedges and garden cleanup'),
  ('Moving & Shifting',  'Home and office shifting, packing and loading');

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
  ((SELECT category_id FROM categories WHERE category_name = 'Painting'), 'Wood Polish / Varnish', 'Furniture and door polishing'),

  ((SELECT category_id FROM categories WHERE category_name = 'AC & Cooling'), 'AC Installation', 'Split or window AC installation and testing'),
  ((SELECT category_id FROM categories WHERE category_name = 'AC & Cooling'), 'AC Deep Cleaning', 'Coil, filter and drain cleaning'),
  ((SELECT category_id FROM categories WHERE category_name = 'AC & Cooling'), 'AC Gas Refill', 'Leak check and refrigerant refill'),
  ((SELECT category_id FROM categories WHERE category_name = 'AC & Cooling'), 'AC Repair', 'Cooling, noise and electrical fault repair'),
  ((SELECT category_id FROM categories WHERE category_name = 'AC & Cooling'), 'AC Uninstall & Shifting', 'Safe removal, transport and reinstall'),

  ((SELECT category_id FROM categories WHERE category_name = 'Pest Control'), 'General Pest Control', 'Spray treatment for common household pests'),
  ((SELECT category_id FROM categories WHERE category_name = 'Pest Control'), 'Termite Treatment', 'Drill-and-fill termite treatment for wood and walls'),
  ((SELECT category_id FROM categories WHERE category_name = 'Pest Control'), 'Cockroach Control', 'Gel and spray treatment for kitchens and bathrooms'),
  ((SELECT category_id FROM categories WHERE category_name = 'Pest Control'), 'Mosquito Fogging', 'Outdoor and indoor fogging for mosquito control'),
  ((SELECT category_id FROM categories WHERE category_name = 'Pest Control'), 'Rodent Control', 'Traps, bait stations and entry-point sealing'),

  ((SELECT category_id FROM categories WHERE category_name = 'Masonry & Tiling'), 'Tile Installation', 'Floor and wall tile laying with grout'),
  ((SELECT category_id FROM categories WHERE category_name = 'Masonry & Tiling'), 'Tile Replacement', 'Remove and replace cracked or loose tiles'),
  ((SELECT category_id FROM categories WHERE category_name = 'Masonry & Tiling'), 'Wall Plastering', 'Cement plaster for interior and exterior walls'),
  ((SELECT category_id FROM categories WHERE category_name = 'Masonry & Tiling'), 'Floor Levelling', 'Repair uneven or damaged floor surfaces'),
  ((SELECT category_id FROM categories WHERE category_name = 'Masonry & Tiling'), 'Brickwork Repair', 'Patch and rebuild damaged brick walls'),

  ((SELECT category_id FROM categories WHERE category_name = 'Welding & Metalwork'), 'Gate Repair', 'Hinge, latch and frame repair for metal gates'),
  ((SELECT category_id FROM categories WHERE category_name = 'Welding & Metalwork'), 'Window Grill Fabrication', 'Custom grills measured, welded and fitted'),
  ((SELECT category_id FROM categories WHERE category_name = 'Welding & Metalwork'), 'Railing Welding', 'Staircase and balcony railing repair'),
  ((SELECT category_id FROM categories WHERE category_name = 'Welding & Metalwork'), 'Metal Door Repair', 'Straighten, weld and refit metal doors'),
  ((SELECT category_id FROM categories WHERE category_name = 'Welding & Metalwork'), 'Custom Metal Fabrication', 'One-off frames, stands and brackets'),

  ((SELECT category_id FROM categories WHERE category_name = 'Gardening & Yard Work'), 'Lawn Mowing', 'Cut, edge and tidy small to medium lawns'),
  ((SELECT category_id FROM categories WHERE category_name = 'Gardening & Yard Work'), 'Hedge Trimming', 'Shape and trim hedges and shrubs'),
  ((SELECT category_id FROM categories WHERE category_name = 'Gardening & Yard Work'), 'Garden Cleanup', 'Clear weeds, leaves and garden waste'),
  ((SELECT category_id FROM categories WHERE category_name = 'Gardening & Yard Work'), 'Tree Branch Pruning', 'Safe pruning of low and overhanging branches'),
  ((SELECT category_id FROM categories WHERE category_name = 'Gardening & Yard Work'), 'Plant Potting', 'Repot, soil refresh and plant setup'),

  ((SELECT category_id FROM categories WHERE category_name = 'Moving & Shifting'), 'Home Shifting', 'Pack, load and move a full household'),
  ((SELECT category_id FROM categories WHERE category_name = 'Moving & Shifting'), 'Office Relocation', 'Desks, chairs, files and equipment moves'),
  ((SELECT category_id FROM categories WHERE category_name = 'Moving & Shifting'), 'Furniture Moving', 'Single-item moves within Birtamod'),
  ((SELECT category_id FROM categories WHERE category_name = 'Moving & Shifting'), 'Packing & Unpacking', 'Boxes, wrapping and unpacking support'),
  ((SELECT category_id FROM categories WHERE category_name = 'Moving & Shifting'), 'Loading & Unloading', 'Labour-only loading and unloading');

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
  ((SELECT service_id FROM services WHERE service_name = 'Wood Polish / Varnish'), 'wood polish'),

  -- AC & Cooling
  ((SELECT service_id FROM services WHERE service_name = 'AC Installation'), 'ac fitting'),
  ((SELECT service_id FROM services WHERE service_name = 'AC Installation'), 'split ac install'),
  ((SELECT service_id FROM services WHERE service_name = 'AC Deep Cleaning'), 'ac service'),
  ((SELECT service_id FROM services WHERE service_name = 'AC Deep Cleaning'), 'ac servicing'),
  ((SELECT service_id FROM services WHERE service_name = 'AC Gas Refill'), 'ac gas filling'),
  ((SELECT service_id FROM services WHERE service_name = 'AC Gas Refill'), 'gas refill'),
  ((SELECT service_id FROM services WHERE service_name = 'AC Repair'), 'ac not cooling'),
  ((SELECT service_id FROM services WHERE service_name = 'AC Repair'), 'air conditioner repair'),
  ((SELECT service_id FROM services WHERE service_name = 'AC Uninstall & Shifting'), 'ac shifting'),
  ((SELECT service_id FROM services WHERE service_name = 'AC Uninstall & Shifting'), 'ac removal'),

  -- Pest Control
  ((SELECT service_id FROM services WHERE service_name = 'General Pest Control'), 'pest control'),
  ((SELECT service_id FROM services WHERE service_name = 'General Pest Control'), 'house pest spray'),
  ((SELECT service_id FROM services WHERE service_name = 'Termite Treatment'), 'termite control'),
  ((SELECT service_id FROM services WHERE service_name = 'Termite Treatment'), 'white ants'),
  ((SELECT service_id FROM services WHERE service_name = 'Cockroach Control'), 'cockroach spray'),
  ((SELECT service_id FROM services WHERE service_name = 'Cockroach Control'), 'kitchen pest control'),
  ((SELECT service_id FROM services WHERE service_name = 'Mosquito Fogging'), 'mosquito spray'),
  ((SELECT service_id FROM services WHERE service_name = 'Mosquito Fogging'), 'fogging'),
  ((SELECT service_id FROM services WHERE service_name = 'Rodent Control'), 'rat control'),
  ((SELECT service_id FROM services WHERE service_name = 'Rodent Control'), 'mouse control'),

  -- Masonry & Tiling
  ((SELECT service_id FROM services WHERE service_name = 'Tile Installation'), 'tiles fitting'),
  ((SELECT service_id FROM services WHERE service_name = 'Tile Installation'), 'floor tiles'),
  ((SELECT service_id FROM services WHERE service_name = 'Tile Replacement'), 'broken tile repair'),
  ((SELECT service_id FROM services WHERE service_name = 'Tile Replacement'), 'tile fixing'),
  ((SELECT service_id FROM services WHERE service_name = 'Wall Plastering'), 'plaster work'),
  ((SELECT service_id FROM services WHERE service_name = 'Wall Plastering'), 'cement plaster'),
  ((SELECT service_id FROM services WHERE service_name = 'Floor Levelling'), 'floor repair'),
  ((SELECT service_id FROM services WHERE service_name = 'Floor Levelling'), 'uneven floor'),
  ((SELECT service_id FROM services WHERE service_name = 'Brickwork Repair'), 'brick wall repair'),
  ((SELECT service_id FROM services WHERE service_name = 'Brickwork Repair'), 'masonry repair'),

  -- Welding & Metalwork
  ((SELECT service_id FROM services WHERE service_name = 'Gate Repair'), 'gate welding'),
  ((SELECT service_id FROM services WHERE service_name = 'Gate Repair'), 'metal gate repair'),
  ((SELECT service_id FROM services WHERE service_name = 'Window Grill Fabrication'), 'window grill'),
  ((SELECT service_id FROM services WHERE service_name = 'Window Grill Fabrication'), 'grill fitting'),
  ((SELECT service_id FROM services WHERE service_name = 'Railing Welding'), 'railing repair'),
  ((SELECT service_id FROM services WHERE service_name = 'Railing Welding'), 'stair railing'),
  ((SELECT service_id FROM services WHERE service_name = 'Metal Door Repair'), 'steel door repair'),
  ((SELECT service_id FROM services WHERE service_name = 'Metal Door Repair'), 'door welding'),
  ((SELECT service_id FROM services WHERE service_name = 'Custom Metal Fabrication'), 'metal fabrication'),
  ((SELECT service_id FROM services WHERE service_name = 'Custom Metal Fabrication'), 'welding work'),

  -- Gardening & Yard Work
  ((SELECT service_id FROM services WHERE service_name = 'Lawn Mowing'), 'grass cutting'),
  ((SELECT service_id FROM services WHERE service_name = 'Lawn Mowing'), 'lawn care'),
  ((SELECT service_id FROM services WHERE service_name = 'Hedge Trimming'), 'hedge cutting'),
  ((SELECT service_id FROM services WHERE service_name = 'Hedge Trimming'), 'shrub trimming'),
  ((SELECT service_id FROM services WHERE service_name = 'Garden Cleanup'), 'garden cleaning'),
  ((SELECT service_id FROM services WHERE service_name = 'Garden Cleanup'), 'yard cleanup'),
  ((SELECT service_id FROM services WHERE service_name = 'Tree Branch Pruning'), 'tree trimming'),
  ((SELECT service_id FROM services WHERE service_name = 'Tree Branch Pruning'), 'branch cutting'),
  ((SELECT service_id FROM services WHERE service_name = 'Plant Potting'), 'repotting'),
  ((SELECT service_id FROM services WHERE service_name = 'Plant Potting'), 'plant setup'),

  -- Moving & Shifting
  ((SELECT service_id FROM services WHERE service_name = 'Home Shifting'), 'house shifting'),
  ((SELECT service_id FROM services WHERE service_name = 'Home Shifting'), 'home move'),
  ((SELECT service_id FROM services WHERE service_name = 'Office Relocation'), 'office shifting'),
  ((SELECT service_id FROM services WHERE service_name = 'Office Relocation'), 'office move'),
  ((SELECT service_id FROM services WHERE service_name = 'Furniture Moving'), 'furniture shifting'),
  ((SELECT service_id FROM services WHERE service_name = 'Furniture Moving'), 'move furniture'),
  ((SELECT service_id FROM services WHERE service_name = 'Packing & Unpacking'), 'packers'),
  ((SELECT service_id FROM services WHERE service_name = 'Packing & Unpacking'), 'packing service'),
  ((SELECT service_id FROM services WHERE service_name = 'Loading & Unloading'), 'loading labour'),
  ((SELECT service_id FROM services WHERE service_name = 'Loading & Unloading'), 'unloading help');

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

-- ---------------------------------------------------------------------------
-- Showcase roster: 10 more technicians and 10 more customers
--
-- Passwords:
--   tech1..tech10@hireatech.local          / Tech@123
--   customer1..customer10@hireatech.local  / Customer@123
--
-- Technicians 1-8 are approved and appear in search. Technicians 9-10 stay
-- pending so the admin approval queue has real work to demonstrate.
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  v_admin_id INTEGER;
  v_tech_id  INTEGER;
  v_names    TEXT[] := ARRAY[
    'Bikash Thapa', 'Suresh Rai', 'Anita Gurung', 'Deepak Limbu', 'Manoj Shrestha',
    'Kamala Devi', 'Prakash Adhikari', 'Rajesh Yadav', 'Sarita Magar', 'Nabin Karki'];
  v_areas    TEXT[] := ARRAY[
    'Birtamod Bazar', 'Birtamod Chowk', 'Anarmani', 'Sanischare', 'Charpane',
    'Ghailadubba', 'Surunga', 'Duhagadhi', 'Jalthal', 'Maidane'];
  v_cats     TEXT[] := ARRAY[
    'Plumbing|Electrical',
    'Carpentry|Painting',
    'Cleaning',
    'Appliance Repair|AC & Cooling',
    'Electrical|AC & Cooling',
    'Cleaning|Gardening & Yard Work|Pest Control',
    'Masonry & Tiling|Painting',
    'Welding & Metalwork|Carpentry|Moving & Shifting',
    'Cleaning|Pest Control',
    'Moving & Shifting|Carpentry'];
  v_bios     TEXT[] := ARRAY[
    'Licensed plumber and electrician with 8 years of hands-on work across Birtamod.',
    'Carpenter and painter who treats every home like his own. Free measurement visit.',
    'Detail-focused home cleaner with a trained two-person team and own supplies.',
    'Appliance and AC technician trained on major brands. Same-day diagnosis.',
    'Electrician specialising in wiring, inverters and air-conditioning installs.',
    'Cleaning and garden care for homes, rentals and small offices.',
    'Mason and painter for tiling, plaster and full-room repainting.',
    'Metalwork and carpentry for gates, grills, doors and custom furniture.',
    'Cleaning and pest-control specialist, now taking bookings in Jalthal.',
    'Mover and carpenter for home shifting, packing and furniture assembly.'];
  v_customer_names TEXT[] := ARRAY[
    'Aayush Basnet', 'Priya Koirala', 'Sandesh Bhattarai', 'Nisha Tamang',
    'Rohit Chaudhary', 'Sabina Poudel', 'Kiran Subba', 'Puja Dahal',
    'Arjun Bhandari', 'Renu Shah'];
  v_visits   NUMERIC[] := ARRAY[200, 250, 200, 300, 250, 200, 300, 250, 200, 300];
  v_cat      TEXT;
  v_email    TEXT;
  v_phone    TEXT;
  v_status   TEXT;
  v_i        INTEGER;
BEGIN
  SELECT user_id INTO v_admin_id FROM users WHERE email = 'admin@hireatech.local';

  FOR v_i IN 1..array_length(v_names, 1) LOOP
    v_email  := 'tech' || v_i || '@hireatech.local';
    v_phone  := '98100000' || lpad(v_i::text, 2, '0');
    v_status := CASE WHEN v_i <= 8 THEN 'approved' ELSE 'pending' END;

    INSERT INTO users (full_name, email, phone, landmark, password_hash, role, area_id, email_verified_at)
    VALUES (v_names[v_i], v_email, v_phone, 'Birtamod, Jhapa',
            '$2b$10$vbsxc9oSvWMHyInFDgUjLeXXXdHaMMt57jktzVjD2x6K9GJmv.nZO',
            'technician',
            (SELECT area_id FROM areas WHERE area_name = v_areas[v_i]), now())
    ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name
    RETURNING user_id INTO v_tech_id;

    INSERT INTO technician_profiles
      (technician_id, bio, visit_charge, approval_status, approved_by, approved_at)
    VALUES
      (v_tech_id, v_bios[v_i], v_visits[v_i], v_status,
       CASE WHEN v_status = 'approved' THEN v_admin_id ELSE NULL END,
       CASE WHEN v_status = 'approved' THEN now() ELSE NULL END)
    ON CONFLICT (technician_id) DO UPDATE
      SET bio = EXCLUDED.bio,
          visit_charge = EXCLUDED.visit_charge,
          approval_status = EXCLUDED.approval_status,
          approved_by = EXCLUDED.approved_by,
          approved_at = EXCLUDED.approved_at;

    FOREACH v_cat IN ARRAY string_to_array(v_cats[v_i], '|') LOOP
      INSERT INTO technician_categories (technician_id, category_id)
      VALUES (v_tech_id, (SELECT category_id FROM categories WHERE category_name = v_cat))
      ON CONFLICT DO NOTHING;

      INSERT INTO technician_services (technician_id, service_id, price)
      SELECT v_tech_id, s.service_id,
             (CASE c.category_name
                WHEN 'Plumbing' THEN 500
                WHEN 'Electrical' THEN 450
                WHEN 'Carpentry' THEN 600
                WHEN 'Cleaning' THEN 900
                WHEN 'Appliance Repair' THEN 800
                WHEN 'Painting' THEN 1200
                WHEN 'AC & Cooling' THEN 1000
                WHEN 'Pest Control' THEN 900
                WHEN 'Masonry & Tiling' THEN 1100
                WHEN 'Welding & Metalwork' THEN 800
                WHEN 'Gardening & Yard Work' THEN 500
                WHEN 'Moving & Shifting' THEN 1500
              END
              + (row_number() OVER (PARTITION BY c.category_id ORDER BY s.service_id) - 1) * 150)::numeric
        FROM services s
        JOIN categories c ON c.category_id = s.category_id
       WHERE c.category_name = v_cat
      ON CONFLICT (technician_id, service_id) DO UPDATE SET price = EXCLUDED.price;
    END LOOP;

    INSERT INTO technician_schedules (technician_id, day_of_week, slot, is_available)
    SELECT v_tech_id, d, s.slot,
           NOT (d = 6 AND s.slot = 'evening' AND v_i % 3 = 0)
      FROM generate_series(1, 6) AS d
     CROSS JOIN (VALUES ('morning'), ('noon'), ('evening')) AS s(slot)
    ON CONFLICT (technician_id, day_of_week, slot)
    DO UPDATE SET is_available = EXCLUDED.is_available;
  END LOOP;

  FOR v_i IN 1..array_length(v_customer_names, 1) LOOP
    v_email := 'customer' || v_i || '@hireatech.local';
    v_phone := '98200000' || lpad(v_i::text, 2, '0');

    INSERT INTO users (full_name, email, phone, landmark, password_hash, role, area_id, email_verified_at)
    VALUES (v_customer_names[v_i], v_email, v_phone, 'Birtamod, Jhapa',
            '$2b$10$oZvU8g0AJHEY0roI6LKG.uvm5et7DIq5agTWGS9ZOb2Py09YjqVsq',
            'customer',
            (SELECT area_id FROM areas ORDER BY area_id LIMIT 1 OFFSET (v_i - 1)), now())
    ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name;
  END LOOP;
END $$;

-- ---------------------------------------------------------------------------
-- Completed jobs and reviews so search cards show real ratings
-- ---------------------------------------------------------------------------
WITH approved_techs AS (
  SELECT tp.technician_id, tp.visit_charge,
         row_number() OVER (ORDER BY tp.technician_id) AS t
    FROM technician_profiles tp
   WHERE tp.approval_status = 'approved'
),
customer_pool AS (
  SELECT user_id,
         row_number() OVER (ORDER BY user_id) AS c,
         count(*) OVER () AS total
    FROM users
   WHERE role = 'customer'
),
ranked_services AS (
  SELECT technician_id, technician_service_id, price,
         row_number() OVER (PARTITION BY technician_id ORDER BY technician_service_id) AS rn,
         count(*) OVER (PARTITION BY technician_id) AS total
    FROM technician_services
),
plan AS (
  SELECT at.technician_id,
         cp.user_id AS customer_id,
         rs.technician_service_id,
         rs.price,
         at.visit_charge,
         current_date - (10 + ((at.t * 5 + n * 7) % 70))::int AS booking_date,
         (ARRAY['morning', 'noon', 'evening'])[1 + (n % 3)] AS slot
    FROM approved_techs at
    CROSS JOIN generate_series(0, 3) AS n
    JOIN ranked_services rs
      ON rs.technician_id = at.technician_id
     AND rs.rn = 1 + (n % rs.total)
    JOIN customer_pool cp ON cp.c = 1 + ((at.t * 3 + n) % cp.total)
)
INSERT INTO bookings (customer_id, technician_id, technician_service_id,
                      booking_date, slot, service_price_snapshot,
                      visit_charge_snapshot, estimated_total, status,
                      responded_at, started_at, completed_at, created_at)
SELECT customer_id, technician_id, technician_service_id,
       booking_date, slot, price, visit_charge, price + visit_charge,
       'completed',
       (booking_date + time '09:00')::timestamptz,
       (booking_date + time '10:00')::timestamptz,
       (booking_date + time '12:30')::timestamptz,
       (booking_date + time '08:30')::timestamptz
  FROM plan;

INSERT INTO reviews (booking_id, customer_id, technician_id, rating, comment)
SELECT b.booking_id, b.customer_id, b.technician_id,
       4 + (b.booking_id % 2),
       (ARRAY[
         'Came on time, explained the problem clearly and fixed it properly.',
         'Fair price and neat work. Would book again.',
         'Quick response and very polite. The problem is fully sorted.',
         'Good work overall, and cleaned up after finishing.',
         'Sorted the issue in one visit. Highly recommended.',
         'Professional and honest about what needed replacing.',
         'Arrived a little late but did a solid job.',
         'Great service and easy to communicate with.'
       ])[1 + (b.booking_id % 8)]
  FROM bookings b
 WHERE b.status = 'completed'
   AND NOT EXISTS (SELECT 1 FROM reviews r WHERE r.booking_id = b.booking_id);

-- ---------------------------------------------------------------------------
-- Live bookings: pending requests, accepted jobs and work in progress
-- (kept for 30 days so the demo dashboards never look empty)
-- ---------------------------------------------------------------------------
INSERT INTO bookings (customer_id, technician_id, technician_service_id,
                      booking_date, slot, service_price_snapshot,
                      visit_charge_snapshot, estimated_total, status,
                      customer_note, responded_at, started_at, expires_at)
SELECT cu.user_id, tp.technician_id, ts.technician_service_id,
       v.booking_date, v.slot, ts.price, tp.visit_charge,
       ts.price + tp.visit_charge, v.status, v.note,
       v.responded_at, v.started_at, now() + interval '30 days'
  FROM (VALUES
    ('customer1@hireatech.local',  'tech@hireatech.local',  'Leaking Tap Repair',        current_date + 1, 'morning', 'pending',    NULL::timestamptz, NULL::timestamptz, 'Kitchen tap keeps dripping even after tightening.'),
    ('customer2@hireatech.local',  'tech@hireatech.local',  'Ceiling Fan Installation',  current_date + 1, 'noon',    'pending',    NULL::timestamptz, NULL::timestamptz, 'Two ceiling fans need installation before Saturday.'),
    ('customer3@hireatech.local',  'tech@hireatech.local',  'Toilet Repair',             current_date + 2, 'evening', 'pending',    NULL::timestamptz, NULL::timestamptz, 'Bathroom flush is running continuously.'),
    ('customer4@hireatech.local',  'tech@hireatech.local',  'Leaking Tap Repair',        current_date + 2, 'morning', 'accepted',   now(), NULL::timestamptz, 'Please bring a spare tap washer.'),
    ('customer5@hireatech.local',  'tech@hireatech.local',  'Switch / Socket Repair',    current_date + 3, 'noon',    'in_progress', now(), now(), 'Switchboard sparks when the kettle is plugged in.'),
    ('customer6@hireatech.local',  'tech1@hireatech.local', 'Pipe Leak Repair',          current_date + 1, 'morning', 'pending',   NULL::timestamptz, NULL::timestamptz, 'Kitchen sink pipe is leaking under the cabinet.'),
    ('customer7@hireatech.local',  'tech1@hireatech.local', 'Switch / Socket Repair',    current_date + 2, 'noon',    'accepted',  now(), NULL::timestamptz, 'Need two new plug points in the study.'),
    ('customer8@hireatech.local',  'tech2@hireatech.local', 'Door Repair',               current_date + 1, 'morning', 'pending',   NULL::timestamptz, NULL::timestamptz, 'Wardrobe door hinge is broken.'),
    ('customer9@hireatech.local',  'tech3@hireatech.local', 'Home Deep Cleaning',        current_date + 3, 'morning', 'accepted',  now(), NULL::timestamptz, 'Deep clean a two-bedroom flat before moving in.'),
    ('customer10@hireatech.local', 'tech4@hireatech.local', 'Refrigerator Repair',       current_date + 1, 'evening', 'in_progress', now(), now(), 'Fridge is cooling only in the freezer section.'),
    ('customer@hireatech.local',   'tech3@hireatech.local', 'Sofa Cleaning',             current_date + 4, 'morning', 'pending',   NULL::timestamptz, NULL::timestamptz, 'Sofa and carpet cleaning for a living room.'),
    ('customer@hireatech.local',   'tech5@hireatech.local', 'Inverter / UPS Setup',      current_date + 2, 'evening', 'accepted',  now(), NULL::timestamptz, 'Inverter is not holding charge during load-shedding.')
  ) AS v(cust_email, tech_email, service_name, booking_date, slot, status, responded_at, started_at, note)
  JOIN users cu ON cu.email = v.cust_email
  JOIN users tu ON tu.email = v.tech_email
  JOIN technician_profiles tp ON tp.technician_id = tu.user_id
  JOIN services s ON s.service_name = v.service_name
  JOIN technician_services ts
    ON ts.technician_id = tp.technician_id
   AND ts.service_id = s.service_id
 WHERE NOT EXISTS (
   SELECT 1 FROM bookings b
    WHERE b.technician_id = tp.technician_id
      AND b.booking_date = v.booking_date
      AND b.slot = v.slot
      AND b.status IN ('pending', 'accepted', 'in_progress')
 );

COMMIT;
