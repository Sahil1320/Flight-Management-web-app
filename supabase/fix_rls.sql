-- ============================================
-- COMPLETE RLS FIX — Run this in Supabase SQL Editor
-- Adds all missing policies for full app functionality
-- ============================================

-- FLIGHTS: Readable by everyone
DROP POLICY IF EXISTS "Flights are viewable by everyone" ON flights;
CREATE POLICY "Flights are viewable by everyone" ON flights FOR SELECT USING (true);

-- SEATS: Readable by everyone + Updatable by authenticated users (for booking)
DROP POLICY IF EXISTS "Seats are viewable by everyone" ON seats;
CREATE POLICY "Seats are viewable by everyone" ON seats FOR SELECT USING (true);

DROP POLICY IF EXISTS "Authenticated users can update seats" ON seats;
CREATE POLICY "Authenticated users can update seats" ON seats FOR UPDATE USING (true) WITH CHECK (true);

-- BOOKINGS: Full CRUD for own bookings
DROP POLICY IF EXISTS "Users can view their own bookings" ON bookings;
CREATE POLICY "Users can view their own bookings" ON bookings FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own bookings" ON bookings;
CREATE POLICY "Users can insert their own bookings" ON bookings FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own bookings" ON bookings;
CREATE POLICY "Users can update their own bookings" ON bookings FOR UPDATE USING (auth.uid() = user_id);

-- PASSENGERS: Insert + Read for own bookings
DROP POLICY IF EXISTS "Users can view passengers of their bookings" ON passengers;
CREATE POLICY "Users can view passengers of their bookings" ON passengers FOR SELECT
  USING (EXISTS (SELECT 1 FROM bookings WHERE bookings.id = passengers.booking_id AND bookings.user_id = auth.uid()));

DROP POLICY IF EXISTS "Users can insert passengers for their bookings" ON passengers;
CREATE POLICY "Users can insert passengers for their bookings" ON passengers FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM bookings WHERE bookings.id = passengers.booking_id AND bookings.user_id = auth.uid()));

-- RESCHEDULES: Read for own bookings
DROP POLICY IF EXISTS "Users can view their own reschedules" ON reschedules;
CREATE POLICY "Users can view their own reschedules" ON reschedules FOR SELECT
  USING (EXISTS (SELECT 1 FROM bookings WHERE bookings.id = reschedules.booking_id AND bookings.user_id = auth.uid()));

DROP POLICY IF EXISTS "Users can insert reschedules for their bookings" ON reschedules;
CREATE POLICY "Users can insert reschedules for their bookings" ON reschedules FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM bookings WHERE bookings.id = reschedules.booking_id AND bookings.user_id = auth.uid()));

-- Verify all policies
SELECT tablename, policyname, cmd FROM pg_policies WHERE schemaname = 'public' ORDER BY tablename;
