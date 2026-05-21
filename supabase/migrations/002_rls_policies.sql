-- Migration: Row Level Security policies
-- Users can only access their own bookings

-- ============================================
-- ENABLE RLS ON ALL TABLES
-- ============================================
ALTER TABLE flights ENABLE ROW LEVEL SECURITY;
ALTER TABLE seats ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE passengers ENABLE ROW LEVEL SECURITY;
ALTER TABLE reschedules ENABLE ROW LEVEL SECURITY;

-- ============================================
-- FLIGHTS: Everyone can read, no direct writes
-- ============================================
CREATE POLICY "Flights are viewable by everyone"
  ON flights FOR SELECT
  USING (true);

-- ============================================
-- SEATS: Everyone can read, updates through RPC only
-- ============================================
CREATE POLICY "Seats are viewable by everyone"
  ON seats FOR SELECT
  USING (true);

-- ============================================
-- BOOKINGS: Users can only see/manage their own
-- ============================================
CREATE POLICY "Users can view their own bookings"
  ON bookings FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own bookings"
  ON bookings FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own bookings"
  ON bookings FOR UPDATE
  USING (auth.uid() = user_id);

-- ============================================
-- PASSENGERS: Users can only see/manage their own
-- ============================================
CREATE POLICY "Users can view passengers of their bookings"
  ON passengers FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM bookings
      WHERE bookings.id = passengers.booking_id
      AND bookings.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert passengers for their bookings"
  ON passengers FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM bookings
      WHERE bookings.id = passengers.booking_id
      AND bookings.user_id = auth.uid()
    )
  );

-- ============================================
-- RESCHEDULES: Users can only see/manage their own
-- ============================================
CREATE POLICY "Users can view their own reschedules"
  ON reschedules FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM bookings
      WHERE bookings.id = reschedules.booking_id
      AND bookings.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert reschedules for their bookings"
  ON reschedules FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM bookings
      WHERE bookings.id = reschedules.booking_id
      AND bookings.user_id = auth.uid()
    )
  );
