-- ============================================
-- ONE-CLICK SEED SCRIPT
-- Run this ENTIRE script in your Supabase SQL Editor
-- (Dashboard → SQL Editor → New Query → Paste → Run)
-- ============================================

-- Step 1: Temporarily allow inserts on flights and seats
CREATE POLICY "temp_allow_insert_flights" ON flights FOR INSERT WITH CHECK (true);
CREATE POLICY "temp_allow_insert_seats" ON seats FOR INSERT WITH CHECK (true);

-- Step 2: Clear any existing data (safe re-run)
DELETE FROM passengers;
DELETE FROM reschedules;
DELETE FROM bookings;
DELETE FROM seats;
DELETE FROM flights;

-- Step 3: Insert flights across many routes
-- Routes cover: DEL, BOM, BLR, MAA, CCU, HYD, GOI, JAI
INSERT INTO flights (id, flight_no, origin, destination, departs_at, arrives_at, aircraft_type, status, base_price)
VALUES
  -- DEL ↔ BOM (Delhi - Mumbai)
  ('11111111-1111-1111-1111-111111111101', 'FM-101', 'DEL', 'BOM', NOW() + INTERVAL '1 day  6 hours', NOW() + INTERVAL '1 day  8 hours', 'Boeing 737', 'scheduled', 4500.00),
  ('11111111-1111-1111-1111-111111111102', 'FM-102', 'DEL', 'BOM', NOW() + INTERVAL '1 day 12 hours', NOW() + INTERVAL '1 day 14 hours 15 minutes', 'Airbus A320', 'scheduled', 5200.00),
  ('11111111-1111-1111-1111-111111111103', 'FM-103', 'DEL', 'BOM', NOW() + INTERVAL '2 days  8 hours', NOW() + INTERVAL '2 days 10 hours', 'Boeing 737', 'scheduled', 3900.00),
  ('11111111-1111-1111-1111-111111111104', 'FM-104', 'DEL', 'BOM', NOW() + INTERVAL '3 days 16 hours', NOW() + INTERVAL '3 days 18 hours 10 minutes', 'Airbus A321', 'scheduled', 6100.00),
  ('11111111-1111-1111-1111-111111111105', 'FM-105', 'BOM', 'DEL', NOW() + INTERVAL '1 day  7 hours', NOW() + INTERVAL '1 day  9 hours 15 minutes', 'Boeing 737', 'scheduled', 4600.00),
  ('11111111-1111-1111-1111-111111111106', 'FM-106', 'BOM', 'DEL', NOW() + INTERVAL '2 days 14 hours', NOW() + INTERVAL '2 days 16 hours 10 minutes', 'Airbus A320', 'scheduled', 5100.00),
  ('11111111-1111-1111-1111-111111111107', 'FM-107', 'BOM', 'DEL', NOW() + INTERVAL '3 days  9 hours', NOW() + INTERVAL '3 days 11 hours 15 minutes', 'Airbus A321', 'scheduled', 4800.00),

  -- BLR ↔ DEL (Bangalore - Delhi)
  ('11111111-1111-1111-1111-111111111108', 'FM-201', 'BLR', 'DEL', NOW() + INTERVAL '1 day  5 hours', NOW() + INTERVAL '1 day  7 hours 45 minutes', 'Boeing 737', 'scheduled', 5800.00),
  ('11111111-1111-1111-1111-111111111109', 'FM-202', 'BLR', 'DEL', NOW() + INTERVAL '2 days 10 hours', NOW() + INTERVAL '2 days 12 hours 30 minutes', 'Airbus A321', 'scheduled', 6100.00),
  ('11111111-1111-1111-1111-111111111110', 'FM-203', 'BLR', 'DEL', NOW() + INTERVAL '4 days 15 hours', NOW() + INTERVAL '4 days 17 hours 45 minutes', 'Boeing 737', 'scheduled', 5500.00),
  ('11111111-1111-1111-1111-111111111111', 'FM-204', 'DEL', 'BLR', NOW() + INTERVAL '1 day 11 hours', NOW() + INTERVAL '1 day 13 hours 40 minutes', 'Airbus A320', 'scheduled', 5700.00),
  ('11111111-1111-1111-1111-111111111112', 'FM-205', 'DEL', 'BLR', NOW() + INTERVAL '3 days  7 hours', NOW() + INTERVAL '3 days  9 hours 45 minutes', 'Boeing 737', 'scheduled', 5400.00),

  -- BOM ↔ MAA (Mumbai - Chennai)
  ('11111111-1111-1111-1111-111111111113', 'FM-301', 'BOM', 'MAA', NOW() + INTERVAL '1 day  6 hours', NOW() + INTERVAL '1 day  7 hours 45 minutes', 'Boeing 737', 'scheduled', 3800.00),
  ('11111111-1111-1111-1111-111111111114', 'FM-302', 'BOM', 'MAA', NOW() + INTERVAL '2 days 13 hours', NOW() + INTERVAL '2 days 15 hours', 'Airbus A320', 'scheduled', 4200.00),
  ('11111111-1111-1111-1111-111111111115', 'FM-303', 'BOM', 'MAA', NOW() + INTERVAL '4 days  8 hours', NOW() + INTERVAL '4 days  9 hours 50 minutes', 'Boeing 737', 'scheduled', 3600.00),
  ('11111111-1111-1111-1111-111111111116', 'FM-304', 'MAA', 'BOM', NOW() + INTERVAL '1 day 10 hours', NOW() + INTERVAL '1 day 11 hours 45 minutes', 'Airbus A320', 'scheduled', 3900.00),
  ('11111111-1111-1111-1111-111111111117', 'FM-305', 'MAA', 'BOM', NOW() + INTERVAL '3 days 16 hours', NOW() + INTERVAL '3 days 17 hours 50 minutes', 'Boeing 737', 'scheduled', 4000.00),

  -- HYD ↔ GOI (Hyderabad - Goa)
  ('11111111-1111-1111-1111-111111111118', 'FM-401', 'HYD', 'GOI', NOW() + INTERVAL '1 day  9 hours', NOW() + INTERVAL '1 day 10 hours 30 minutes', 'Boeing 737', 'scheduled', 3200.00),
  ('11111111-1111-1111-1111-111111111119', 'FM-402', 'HYD', 'GOI', NOW() + INTERVAL '3 days 14 hours', NOW() + INTERVAL '3 days 15 hours 30 minutes', 'Airbus A320', 'scheduled', 3600.00),
  ('11111111-1111-1111-1111-111111111120', 'FM-403', 'GOI', 'HYD', NOW() + INTERVAL '2 days  8 hours', NOW() + INTERVAL '2 days  9 hours 30 minutes', 'Boeing 737', 'scheduled', 3300.00),
  ('11111111-1111-1111-1111-111111111121', 'FM-404', 'GOI', 'HYD', NOW() + INTERVAL '5 days 11 hours', NOW() + INTERVAL '5 days 12 hours 35 minutes', 'Airbus A320', 'scheduled', 3500.00),

  -- DEL ↔ CCU (Delhi - Kolkata)
  ('11111111-1111-1111-1111-111111111122', 'FM-501', 'DEL', 'CCU', NOW() + INTERVAL '1 day  6 hours', NOW() + INTERVAL '1 day  8 hours 15 minutes', 'Airbus A320', 'scheduled', 4800.00),
  ('11111111-1111-1111-1111-111111111123', 'FM-502', 'DEL', 'CCU', NOW() + INTERVAL '2 days 15 hours', NOW() + INTERVAL '2 days 17 hours 10 minutes', 'Boeing 737', 'scheduled', 4500.00),
  ('11111111-1111-1111-1111-111111111124', 'FM-503', 'CCU', 'DEL', NOW() + INTERVAL '1 day 10 hours', NOW() + INTERVAL '1 day 12 hours 20 minutes', 'Airbus A321', 'scheduled', 5000.00),
  ('11111111-1111-1111-1111-111111111125', 'FM-504', 'CCU', 'DEL', NOW() + INTERVAL '3 days  7 hours', NOW() + INTERVAL '3 days  9 hours 15 minutes', 'Boeing 737', 'scheduled', 4700.00),

  -- DEL ↔ JAI (Delhi - Jaipur)
  ('11111111-1111-1111-1111-111111111126', 'FM-601', 'DEL', 'JAI', NOW() + INTERVAL '1 day  8 hours', NOW() + INTERVAL '1 day  9 hours', 'Boeing 737', 'scheduled', 2200.00),
  ('11111111-1111-1111-1111-111111111127', 'FM-602', 'DEL', 'JAI', NOW() + INTERVAL '2 days 17 hours', NOW() + INTERVAL '2 days 18 hours 5 minutes', 'Airbus A320', 'scheduled', 2500.00),
  ('11111111-1111-1111-1111-111111111128', 'FM-603', 'JAI', 'DEL', NOW() + INTERVAL '1 day 12 hours', NOW() + INTERVAL '1 day 13 hours', 'Boeing 737', 'scheduled', 2300.00),
  ('11111111-1111-1111-1111-111111111129', 'FM-604', 'JAI', 'DEL', NOW() + INTERVAL '4 days  6 hours', NOW() + INTERVAL '4 days  7 hours 5 minutes', 'Airbus A320', 'scheduled', 2600.00),

  -- BLR ↔ BOM (Bangalore - Mumbai)
  ('11111111-1111-1111-1111-111111111130', 'FM-701', 'BLR', 'BOM', NOW() + INTERVAL '1 day  7 hours', NOW() + INTERVAL '1 day  8 hours 45 minutes', 'Boeing 737', 'scheduled', 3500.00),
  ('11111111-1111-1111-1111-111111111131', 'FM-702', 'BLR', 'BOM', NOW() + INTERVAL '3 days 13 hours', NOW() + INTERVAL '3 days 14 hours 40 minutes', 'Airbus A320', 'scheduled', 3800.00),
  ('11111111-1111-1111-1111-111111111132', 'FM-703', 'BOM', 'BLR', NOW() + INTERVAL '1 day 16 hours', NOW() + INTERVAL '1 day 17 hours 50 minutes', 'Boeing 737', 'scheduled', 3600.00),
  ('11111111-1111-1111-1111-111111111133', 'FM-704', 'BOM', 'BLR', NOW() + INTERVAL '4 days  9 hours', NOW() + INTERVAL '4 days 10 hours 45 minutes', 'Airbus A321', 'scheduled', 4000.00),

  -- CCU ↔ BLR (Kolkata - Bangalore)
  ('11111111-1111-1111-1111-111111111134', 'FM-801', 'CCU', 'BLR', NOW() + INTERVAL '1 day 10 hours', NOW() + INTERVAL '1 day 12 hours 30 minutes', 'Boeing 737', 'scheduled', 5500.00),
  ('11111111-1111-1111-1111-111111111135', 'FM-802', 'BLR', 'CCU', NOW() + INTERVAL '2 days  6 hours', NOW() + INTERVAL '2 days  8 hours 35 minutes', 'Airbus A320', 'scheduled', 5300.00),

  -- HYD ↔ DEL (Hyderabad - Delhi)
  ('11111111-1111-1111-1111-111111111136', 'FM-901', 'HYD', 'DEL', NOW() + INTERVAL '1 day  5 hours', NOW() + INTERVAL '1 day  7 hours 20 minutes', 'Airbus A320', 'scheduled', 5200.00),
  ('11111111-1111-1111-1111-111111111137', 'FM-902', 'HYD', 'DEL', NOW() + INTERVAL '3 days 11 hours', NOW() + INTERVAL '3 days 13 hours 15 minutes', 'Boeing 737', 'scheduled', 4900.00),
  ('11111111-1111-1111-1111-111111111138', 'FM-903', 'DEL', 'HYD', NOW() + INTERVAL '1 day 14 hours', NOW() + INTERVAL '1 day 16 hours 15 minutes', 'Airbus A321', 'scheduled', 5300.00),
  ('11111111-1111-1111-1111-111111111139', 'FM-904', 'DEL', 'HYD', NOW() + INTERVAL '4 days  8 hours', NOW() + INTERVAL '4 days 10 hours 20 minutes', 'Boeing 737', 'scheduled', 4800.00),

  -- MAA ↔ BLR (Chennai - Bangalore)
  ('11111111-1111-1111-1111-111111111140', 'FM-1001', 'MAA', 'BLR', NOW() + INTERVAL '1 day  7 hours', NOW() + INTERVAL '1 day  8 hours', 'Boeing 737', 'scheduled', 2000.00),
  ('11111111-1111-1111-1111-111111111141', 'FM-1002', 'MAA', 'BLR', NOW() + INTERVAL '3 days 15 hours', NOW() + INTERVAL '3 days 16 hours 5 minutes', 'Airbus A320', 'scheduled', 2400.00),
  ('11111111-1111-1111-1111-111111111142', 'FM-1003', 'BLR', 'MAA', NOW() + INTERVAL '1 day 11 hours', NOW() + INTERVAL '1 day 12 hours', 'Boeing 737', 'scheduled', 2100.00),
  ('11111111-1111-1111-1111-111111111143', 'FM-1004', 'BLR', 'MAA', NOW() + INTERVAL '2 days 17 hours', NOW() + INTERVAL '2 days 18 hours 5 minutes', 'Airbus A320', 'scheduled', 2300.00),

  -- GOI ↔ BOM (Goa - Mumbai)
  ('11111111-1111-1111-1111-111111111144', 'FM-1101', 'GOI', 'BOM', NOW() + INTERVAL '1 day  9 hours', NOW() + INTERVAL '1 day 10 hours 15 minutes', 'Boeing 737', 'scheduled', 2800.00),
  ('11111111-1111-1111-1111-111111111145', 'FM-1102', 'BOM', 'GOI', NOW() + INTERVAL '2 days 15 hours', NOW() + INTERVAL '2 days 16 hours 10 minutes', 'Airbus A320', 'scheduled', 3000.00),
  ('11111111-1111-1111-1111-111111111146', 'FM-1103', 'GOI', 'BOM', NOW() + INTERVAL '4 days  7 hours', NOW() + INTERVAL '4 days  8 hours 20 minutes', 'Boeing 737', 'scheduled', 2700.00),
  ('11111111-1111-1111-1111-111111111147', 'FM-1104', 'BOM', 'GOI', NOW() + INTERVAL '5 days 10 hours', NOW() + INTERVAL '5 days 11 hours 15 minutes', 'Airbus A321', 'scheduled', 3200.00),

  -- GOI ↔ DEL (Goa - Delhi)
  ('11111111-1111-1111-1111-111111111148', 'FM-1201', 'GOI', 'DEL', NOW() + INTERVAL '1 day 10 hours', NOW() + INTERVAL '1 day 12 hours 30 minutes', 'Airbus A320', 'scheduled', 5600.00),
  ('11111111-1111-1111-1111-111111111149', 'FM-1202', 'DEL', 'GOI', NOW() + INTERVAL '2 days  6 hours', NOW() + INTERVAL '2 days  8 hours 30 minutes', 'Boeing 737', 'scheduled', 5400.00),

  -- JAI ↔ BOM (Jaipur - Mumbai)
  ('11111111-1111-1111-1111-111111111150', 'FM-1301', 'JAI', 'BOM', NOW() + INTERVAL '1 day  8 hours', NOW() + INTERVAL '1 day 10 hours', 'Boeing 737', 'scheduled', 4200.00),
  ('11111111-1111-1111-1111-111111111151', 'FM-1302', 'BOM', 'JAI', NOW() + INTERVAL '3 days 14 hours', NOW() + INTERVAL '3 days 16 hours 5 minutes', 'Airbus A320', 'scheduled', 4400.00),

  -- CCU ↔ MAA (Kolkata - Chennai)
  ('11111111-1111-1111-1111-111111111152', 'FM-1401', 'CCU', 'MAA', NOW() + INTERVAL '1 day 11 hours', NOW() + INTERVAL '1 day 13 hours 20 minutes', 'Boeing 737', 'scheduled', 4600.00),
  ('11111111-1111-1111-1111-111111111153', 'FM-1402', 'MAA', 'CCU', NOW() + INTERVAL '2 days  7 hours', NOW() + INTERVAL '2 days  9 hours 25 minutes', 'Airbus A320', 'scheduled', 4800.00),

  -- HYD ↔ BOM (Hyderabad - Mumbai)
  ('11111111-1111-1111-1111-111111111154', 'FM-1501', 'HYD', 'BOM', NOW() + INTERVAL '1 day  6 hours', NOW() + INTERVAL '1 day  7 hours 25 minutes', 'Airbus A320', 'scheduled', 3400.00),
  ('11111111-1111-1111-1111-111111111155', 'FM-1502', 'BOM', 'HYD', NOW() + INTERVAL '2 days 18 hours', NOW() + INTERVAL '2 days 19 hours 20 minutes', 'Boeing 737', 'scheduled', 3300.00),
  ('11111111-1111-1111-1111-111111111156', 'FM-1503', 'HYD', 'BOM', NOW() + INTERVAL '4 days 12 hours', NOW() + INTERVAL '4 days 13 hours 30 minutes', 'Airbus A321', 'scheduled', 3700.00),

  -- HYD ↔ BLR (Hyderabad - Bangalore)
  ('11111111-1111-1111-1111-111111111157', 'FM-1601', 'HYD', 'BLR', NOW() + INTERVAL '1 day 10 hours', NOW() + INTERVAL '1 day 11 hours 15 minutes', 'Boeing 737', 'scheduled', 2600.00),
  ('11111111-1111-1111-1111-111111111158', 'FM-1602', 'BLR', 'HYD', NOW() + INTERVAL '2 days  9 hours', NOW() + INTERVAL '2 days 10 hours 10 minutes', 'Airbus A320', 'scheduled', 2700.00),

  -- CCU ↔ BOM (Kolkata - Mumbai)
  ('11111111-1111-1111-1111-111111111159', 'FM-1701', 'CCU', 'BOM', NOW() + INTERVAL '1 day 12 hours', NOW() + INTERVAL '1 day 14 hours 45 minutes', 'Boeing 737', 'scheduled', 5800.00),
  ('11111111-1111-1111-1111-111111111160', 'FM-1702', 'BOM', 'CCU', NOW() + INTERVAL '3 days  8 hours', NOW() + INTERVAL '3 days 10 hours 40 minutes', 'Airbus A320', 'scheduled', 5600.00),

  -- JAI ↔ GOI (Jaipur - Goa)
  ('11111111-1111-1111-1111-111111111161', 'FM-1801', 'JAI', 'GOI', NOW() + INTERVAL '2 days  7 hours', NOW() + INTERVAL '2 days  9 hours 15 minutes', 'Boeing 737', 'scheduled', 4800.00),
  ('11111111-1111-1111-1111-111111111162', 'FM-1802', 'GOI', 'JAI', NOW() + INTERVAL '3 days 14 hours', NOW() + INTERVAL '3 days 16 hours 20 minutes', 'Airbus A320', 'scheduled', 5000.00),

  -- MAA ↔ HYD (Chennai - Hyderabad)
  ('11111111-1111-1111-1111-111111111163', 'FM-1901', 'MAA', 'HYD', NOW() + INTERVAL '1 day  8 hours', NOW() + INTERVAL '1 day  9 hours 10 minutes', 'Boeing 737', 'scheduled', 2200.00),
  ('11111111-1111-1111-1111-111111111164', 'FM-1902', 'HYD', 'MAA', NOW() + INTERVAL '2 days 15 hours', NOW() + INTERVAL '2 days 16 hours 15 minutes', 'Airbus A320', 'scheduled', 2400.00);

-- Step 4: Generate full seat maps for all flights
DO $$
DECLARE
  flight RECORD;
  row_num INTEGER;
  col TEXT;
  extra_fee NUMERIC;
  cols TEXT[];
BEGIN
  FOR flight IN SELECT id FROM flights LOOP
    -- First Class: Rows 1-2, Columns A-D
    FOR row_num IN 1..2 LOOP
      cols := ARRAY['A', 'B', 'C', 'D'];
      FOREACH col IN ARRAY cols LOOP
        INSERT INTO seats (flight_id, seat_number, class, is_available, extra_fee)
        VALUES (flight.id, row_num || col, 'first', true, 2500.00);
      END LOOP;
    END LOOP;

    -- Business Class: Rows 3-5, Columns A-F
    FOR row_num IN 3..5 LOOP
      cols := ARRAY['A', 'B', 'C', 'D', 'E', 'F'];
      FOREACH col IN ARRAY cols LOOP
        IF col IN ('A', 'F') THEN
          extra_fee := 800.00;
        ELSE
          extra_fee := 500.00;
        END IF;
        INSERT INTO seats (flight_id, seat_number, class, is_available, extra_fee)
        VALUES (flight.id, row_num || col, 'business', true, extra_fee);
      END LOOP;
    END LOOP;

    -- Economy Class: Rows 6-20, Columns A-F
    FOR row_num IN 6..20 LOOP
      cols := ARRAY['A', 'B', 'C', 'D', 'E', 'F'];
      FOREACH col IN ARRAY cols LOOP
        IF row_num IN (10, 15) THEN
          extra_fee := 300.00;
        ELSIF col IN ('A', 'F') THEN
          extra_fee := 150.00;
        ELSE
          extra_fee := 0.00;
        END IF;
        INSERT INTO seats (flight_id, seat_number, class, is_available, extra_fee)
        VALUES (flight.id, row_num || col, 'economy', true, extra_fee);
      END LOOP;
    END LOOP;

    -- Mark some seats as occupied for realism
    UPDATE seats SET is_available = false
    WHERE flight_id = flight.id
    AND seat_number IN ('1A', '3B', '7C', '8D', '12A', '15F', '18B');
  END LOOP;
END $$;

-- Step 5: Remove temporary insert policies (keep data secure)
DROP POLICY "temp_allow_insert_flights" ON flights;
DROP POLICY "temp_allow_insert_seats" ON seats;

-- Done! Verify:
SELECT 'Flights: ' || COUNT(*) FROM flights
UNION ALL
SELECT 'Seats: ' || COUNT(*) FROM seats;
