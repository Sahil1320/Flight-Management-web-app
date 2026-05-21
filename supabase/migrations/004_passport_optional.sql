-- Migration: Make passport_no optional for domestic (India) flights
-- Since all airports in the system are Indian, passport is not required

-- 1. Allow NULL for passport_no in passengers table
ALTER TABLE passengers ALTER COLUMN passport_no DROP NOT NULL;
ALTER TABLE passengers ALTER COLUMN passport_no SET DEFAULT '';

-- 2. Update reserve_seat RPC to handle empty/null passport
CREATE OR REPLACE FUNCTION reserve_seat(
  p_seat_id UUID,
  p_flight_id UUID,
  p_user_id UUID,
  p_total_price NUMERIC,
  p_pnr_code TEXT,
  p_passenger_name TEXT,
  p_passport_no TEXT,
  p_nationality TEXT,
  p_dob DATE
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_seat RECORD;
  v_booking_id UUID;
BEGIN
  -- Lock the seat row to prevent race conditions
  SELECT * INTO v_seat
  FROM seats
  WHERE id = p_seat_id AND flight_id = p_flight_id
  FOR UPDATE;

  -- Check if seat exists
  IF v_seat IS NULL THEN
    RETURN json_build_object('success', false, 'error', 'Seat not found');
  END IF;

  -- Check if seat is available
  IF NOT v_seat.is_available THEN
    RETURN json_build_object('success', false, 'error', 'Seat is already booked');
  END IF;

  -- Mark seat as unavailable
  UPDATE seats SET is_available = false WHERE id = p_seat_id;

  -- Create booking
  INSERT INTO bookings (user_id, flight_id, seat_id, total_price, pnr_code, status)
  VALUES (p_user_id, p_flight_id, p_seat_id, p_total_price, p_pnr_code, 'confirmed')
  RETURNING id INTO v_booking_id;

  -- Create passenger record (passport_no can be empty for domestic flights)
  INSERT INTO passengers (booking_id, full_name, passport_no, nationality, dob)
  VALUES (v_booking_id, p_passenger_name, COALESCE(NULLIF(p_passport_no, ''), NULL), p_nationality, p_dob);

  RETURN json_build_object(
    'success', true,
    'booking_id', v_booking_id,
    'pnr_code', p_pnr_code
  );
END;
$$;
