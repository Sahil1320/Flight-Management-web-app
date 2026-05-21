-- Seed data: 8 flights across 4 routes with full seat maps
-- Test user: test@flightmanager.com / Test@12345

-- ============================================
-- FLIGHTS (8 flights across 4 routes)
-- ============================================

-- Route 1: DEL → BOM (Delhi to Mumbai)
INSERT INTO flights (id, flight_no, origin, destination, departs_at, arrives_at, aircraft_type, status, base_price)
VALUES
  ('11111111-1111-1111-1111-111111111101', 'FM-101', 'DEL', 'BOM', NOW() + INTERVAL '3 days', NOW() + INTERVAL '3 days 2 hours', 'Boeing 737', 'scheduled', 4500.00),
  ('11111111-1111-1111-1111-111111111102', 'FM-102', 'DEL', 'BOM', NOW() + INTERVAL '5 days', NOW() + INTERVAL '5 days 2 hours 15 minutes', 'Airbus A320', 'scheduled', 5200.00);

-- Route 2: BLR → DEL (Bangalore to Delhi)
INSERT INTO flights (id, flight_no, origin, destination, departs_at, arrives_at, aircraft_type, status, base_price)
VALUES
  ('11111111-1111-1111-1111-111111111103', 'FM-203', 'BLR', 'DEL', NOW() + INTERVAL '2 days', NOW() + INTERVAL '2 days 2 hours 45 minutes', 'Boeing 737', 'scheduled', 5800.00),
  ('11111111-1111-1111-1111-111111111104', 'FM-204', 'BLR', 'DEL', NOW() + INTERVAL '4 days', NOW() + INTERVAL '4 days 2 hours 30 minutes', 'Airbus A321', 'scheduled', 6100.00);

-- Route 3: BOM → MAA (Mumbai to Chennai)
INSERT INTO flights (id, flight_no, origin, destination, departs_at, arrives_at, aircraft_type, status, base_price)
VALUES
  ('11111111-1111-1111-1111-111111111105', 'FM-305', 'BOM', 'MAA', NOW() + INTERVAL '1 day', NOW() + INTERVAL '1 day 1 hour 45 minutes', 'Boeing 737', 'scheduled', 3800.00),
  ('11111111-1111-1111-1111-111111111106', 'FM-306', 'BOM', 'MAA', NOW() + INTERVAL '6 days', NOW() + INTERVAL '6 days 2 hours', 'Airbus A320', 'scheduled', 4200.00);

-- Route 4: HYD → GOI (Hyderabad to Goa)
INSERT INTO flights (id, flight_no, origin, destination, departs_at, arrives_at, aircraft_type, status, base_price)
VALUES
  ('11111111-1111-1111-1111-111111111107', 'FM-407', 'HYD', 'GOI', NOW() + INTERVAL '3 days', NOW() + INTERVAL '3 days 1 hour 30 minutes', 'Boeing 737', 'scheduled', 3200.00),
  ('11111111-1111-1111-1111-111111111108', 'FM-408', 'HYD', 'GOI', NOW() + INTERVAL '7 days', NOW() + INTERVAL '7 days 1 hour 45 minutes', 'Airbus A320', 'scheduled', 3600.00);

-- ============================================
-- SEATS (Full seat map per flight)
-- Layout: First (rows 1-2, A-D), Business (rows 3-5, A-F), Economy (rows 6-20, A-F)
-- ============================================

-- Function to generate seats for a flight
DO $$
DECLARE
  flight RECORD;
  row_num INTEGER;
  col TEXT;
  seat_class TEXT;
  extra_fee NUMERIC;
  cols TEXT[];
BEGIN
  FOR flight IN SELECT id FROM flights LOOP
    -- First Class: Rows 1-2, Columns A-D (wider seats)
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
        -- Window and aisle premium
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
        -- Exit row and window premium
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

    -- Mark some seats as occupied to make it realistic
    UPDATE seats SET is_available = false
    WHERE flight_id = flight.id
    AND seat_number IN ('1A', '3B', '7C', '8D', '12A', '15F', '18B');

  END LOOP;
END $$;
