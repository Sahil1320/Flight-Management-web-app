-- Migration: RPC Functions for atomic operations

-- ============================================
-- 1. SEAT LOCK RPC — Prevents double-booking race conditions
-- Uses SELECT FOR UPDATE to lock the seat row during transaction
-- ============================================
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

  -- Create passenger record
  INSERT INTO passengers (booking_id, full_name, passport_no, nationality, dob)
  VALUES (v_booking_id, p_passenger_name, p_passport_no, p_nationality, p_dob);

  RETURN json_build_object(
    'success', true,
    'booking_id', v_booking_id,
    'pnr_code', p_pnr_code
  );
END;
$$;

-- ============================================
-- 2. CANCEL BOOKING RPC — Atomically cancels booking and frees seat
-- Enforces 2-hour cancellation rule at DB level
-- ============================================
CREATE OR REPLACE FUNCTION cancel_booking(
  p_booking_id UUID,
  p_user_id UUID
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_booking RECORD;
  v_flight RECORD;
BEGIN
  -- Get booking with lock
  SELECT * INTO v_booking
  FROM bookings
  WHERE id = p_booking_id AND user_id = p_user_id
  FOR UPDATE;

  IF v_booking IS NULL THEN
    RETURN json_build_object('success', false, 'error', 'Booking not found');
  END IF;

  IF v_booking.status = 'cancelled' THEN
    RETURN json_build_object('success', false, 'error', 'Booking is already cancelled');
  END IF;

  -- Get flight to check departure time
  SELECT * INTO v_flight
  FROM flights
  WHERE id = v_booking.flight_id;

  -- Enforce 2-hour cancellation rule
  IF v_flight.departs_at <= (NOW() + INTERVAL '2 hours') THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Cannot cancel within 2 hours of departure'
    );
  END IF;

  -- Cancel booking
  UPDATE bookings SET status = 'cancelled' WHERE id = p_booking_id;

  -- Free the seat
  UPDATE seats SET is_available = true WHERE id = v_booking.seat_id;

  RETURN json_build_object('success', true);
END;
$$;

-- ============================================
-- 3. RESCHEDULE BOOKING RPC — Atomically reschedules booking
-- ============================================
CREATE OR REPLACE FUNCTION reschedule_booking(
  p_booking_id UUID,
  p_user_id UUID,
  p_new_flight_id UUID,
  p_new_seat_id UUID,
  p_fee_charged NUMERIC
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_booking RECORD;
  v_new_seat RECORD;
  v_old_flight_id UUID;
BEGIN
  -- Get booking with lock
  SELECT * INTO v_booking
  FROM bookings
  WHERE id = p_booking_id AND user_id = p_user_id
  FOR UPDATE;

  IF v_booking IS NULL THEN
    RETURN json_build_object('success', false, 'error', 'Booking not found');
  END IF;

  IF v_booking.status = 'cancelled' THEN
    RETURN json_build_object('success', false, 'error', 'Cannot reschedule a cancelled booking');
  END IF;

  -- Lock and check new seat
  SELECT * INTO v_new_seat
  FROM seats
  WHERE id = p_new_seat_id AND flight_id = p_new_flight_id
  FOR UPDATE;

  IF v_new_seat IS NULL THEN
    RETURN json_build_object('success', false, 'error', 'New seat not found');
  END IF;

  IF NOT v_new_seat.is_available THEN
    RETURN json_build_object('success', false, 'error', 'New seat is already booked');
  END IF;

  v_old_flight_id := v_booking.flight_id;

  -- Free old seat
  UPDATE seats SET is_available = true WHERE id = v_booking.seat_id;

  -- Book new seat
  UPDATE seats SET is_available = false WHERE id = p_new_seat_id;

  -- Update booking
  UPDATE bookings
  SET flight_id = p_new_flight_id,
      seat_id = p_new_seat_id,
      status = 'rescheduled',
      total_price = v_booking.total_price + p_fee_charged
  WHERE id = p_booking_id;

  -- Record reschedule
  INSERT INTO reschedules (booking_id, old_flight_id, new_flight_id, fee_charged)
  VALUES (p_booking_id, v_old_flight_id, p_new_flight_id, p_fee_charged);

  RETURN json_build_object('success', true);
END;
$$;

-- ============================================
-- 4. DB-LEVEL TRIGGER: Reject cancellations within 2 hours
-- Additional safety net as a trigger
-- ============================================
CREATE OR REPLACE FUNCTION check_cancellation_time()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_flight RECORD;
BEGIN
  -- Only check when status is being changed to 'cancelled'
  IF NEW.status = 'cancelled' AND OLD.status != 'cancelled' THEN
    SELECT * INTO v_flight FROM flights WHERE id = NEW.flight_id;

    IF v_flight.departs_at <= (NOW() + INTERVAL '2 hours') THEN
      RAISE EXCEPTION 'Cannot cancel booking within 2 hours of departure';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_check_cancellation_time
  BEFORE UPDATE ON bookings
  FOR EACH ROW
  EXECUTE FUNCTION check_cancellation_time();

-- ============================================
-- Enable Realtime on seats table for live updates
-- ============================================
ALTER PUBLICATION supabase_realtime ADD TABLE seats;
