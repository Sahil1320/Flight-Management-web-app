'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useFlightStore } from '@/store/useFlightStore';
import type { Booking, Flight, Seat, Passenger } from '@/types/database';
import { format } from 'date-fns';
import Link from 'next/link';

function ConfirmationContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { confirmedPnr, selectedFlight, selectedSeat, passengerForms, resetBookingFlow } = useFlightStore();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [flight, setFlight] = useState<Flight | null>(selectedFlight);
  const [seat, setSeat] = useState<Seat | null>(selectedSeat);
  const [passenger, setPassenger] = useState<Passenger | null>(null);
  const [loading, setLoading] = useState(true);
  const [dbFetched, setDbFetched] = useState(false);

  const bookingId = searchParams.get('bookingId') || '';
  const pnrFromUrl = searchParams.get('pnr') || confirmedPnr || '';

  useEffect(() => {
    const fetchBooking = async () => {
      if (!bookingId) {
        setLoading(false);
        return;
      }
      setLoading(true);
      const supabase = createClient();

      const { data: bookingData, error: bookingError } = await supabase
        .from('bookings')
        .select('*')
        .eq('id', bookingId)
        .single();

      if (bookingError) {
        console.warn('Could not fetch booking from DB:', bookingError.message);
      }

      if (bookingData) {
        setBooking(bookingData);
        setDbFetched(true);

        // Fetch flight
        const { data: flightData } = await supabase
          .from('flights')
          .select('*')
          .eq('id', bookingData.flight_id)
          .single();
        if (flightData) setFlight(flightData);

        // Fetch seat
        const { data: seatData } = await supabase
          .from('seats')
          .select('*')
          .eq('id', bookingData.seat_id)
          .single();
        if (seatData) setSeat(seatData);

        // Fetch passenger
        const { data: passengerData } = await supabase
          .from('passengers')
          .select('*')
          .eq('booking_id', bookingId)
          .single();
        if (passengerData) setPassenger(passengerData);
      }

      setLoading(false);
    };

    fetchBooking();
  }, [bookingId]);

  const handleNewBooking = () => {
    resetBookingFlow();
    router.push('/');
  };

  if (loading) {
    return (
      <div className="min-h-screen hero-gradient flex items-center justify-center">
        <div className="spinner" style={{ width: 40, height: 40 }} />
      </div>
    );
  }

  // Use store data as fallback if DB query failed but we have store data
  const displayFlight = flight || selectedFlight;
  const displaySeat = seat || selectedSeat;
  const displayPnr = pnrFromUrl || booking?.pnr_code || 'N/A';
  const displayPassengerName = passenger?.full_name || passengerForms?.[0]?.full_name || '';
  const displayPassengerNationality = passenger?.nationality || passengerForms?.[0]?.nationality || '';

  // If we have neither DB data nor store data, show not found
  if (!displayFlight && !booking) {
    return (
      <div className="min-h-screen hero-gradient flex items-center justify-center">
        <div className="text-center">
          <p className="text-surface-400 mb-4">Booking not found</p>
          <button onClick={() => router.push('/')} className="text-primary-400 hover:text-primary-300">
            Go to Search
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen hero-gradient">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Success Animation */}
        <div className="text-center mb-10 animate-fade-in">
          <div className="w-20 h-20 rounded-full bg-green-500/20 border-2 border-green-500/50 flex items-center justify-center mx-auto mb-6">
            <svg className="w-10 h-10 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Booking Confirmed!</h1>
          <p className="text-surface-400">Your flight has been booked successfully</p>
        </div>

        {/* PNR Card */}
        <div className="glass-card rounded-2xl p-6 mb-6 text-center animate-fade-in">
          <p className="text-xs font-semibold text-surface-400 uppercase tracking-widest mb-2">Your PNR Code</p>
          <p className="text-4xl font-bold gradient-text tracking-wider">
            {displayPnr}
          </p>
          <p className="text-surface-500 text-xs mt-2">Save this code for future reference</p>
        </div>

        {/* Booking Details */}
        {displayFlight && (
          <div className="glass-card rounded-2xl p-6 mb-6 animate-fade-in">
            <h2 className="text-lg font-semibold text-white mb-6">Flight Details</h2>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-surface-400 text-sm">Flight</span>
                <span className="text-white font-semibold">{displayFlight.flight_no}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-surface-400 text-sm">Route</span>
                <span className="text-white">{displayFlight.origin} → {displayFlight.destination}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-surface-400 text-sm">Departure</span>
                <span className="text-white">
                  {format(new Date(displayFlight.departs_at), 'MMM d, yyyy · HH:mm')}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-surface-400 text-sm">Arrival</span>
                <span className="text-white">
                  {format(new Date(displayFlight.arrives_at), 'MMM d, yyyy · HH:mm')}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-surface-400 text-sm">Aircraft</span>
                <span className="text-white">{displayFlight.aircraft_type}</span>
              </div>
              {displaySeat && (
                <div className="flex justify-between items-center">
                  <span className="text-surface-400 text-sm">Seat</span>
                  <span className="text-white">{displaySeat.seat_number} ({displaySeat.class})</span>
                </div>
              )}
              <div className="flex justify-between items-center">
                <span className="text-surface-400 text-sm">Status</span>
                <span className="badge badge-confirmed">{booking?.status || 'confirmed'}</span>
              </div>
              <div className="border-t border-surface-700/50 pt-4 flex justify-between items-center">
                <span className="text-white font-semibold">Total Paid</span>
                <span className="text-2xl font-bold gradient-text">
                  ₹{booking
                    ? Number(booking.total_price).toLocaleString('en-IN')
                    : (displayFlight.base_price + (displaySeat?.extra_fee || 0)).toLocaleString('en-IN')
                  }
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Passenger Details */}
        {(displayPassengerName) && (
          <div className="glass-card rounded-2xl p-6 mb-6 animate-fade-in">
            <h2 className="text-lg font-semibold text-white mb-4">Passenger</h2>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-surface-400 text-sm">Name</span>
                <span className="text-white">{displayPassengerName}</span>
              </div>
              {displayPassengerNationality && (
                <div className="flex justify-between">
                  <span className="text-surface-400 text-sm">Nationality</span>
                  <span className="text-white">{displayPassengerNationality}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 animate-fade-in">
          <Link
            href="/bookings"
            className="flex-1 py-3 text-center border border-surface-600 text-surface-300 hover:text-white hover:border-surface-400 font-medium rounded-xl transition-all"
          >
            View My Bookings
          </Link>
          <button
            onClick={handleNewBooking}
            className="flex-1 py-3 bg-gradient-to-r from-primary-600 to-accent-600 hover:from-primary-500 hover:to-accent-500 text-white font-semibold rounded-xl transition-all shadow-lg shadow-primary-500/25"
          >
            Book Another Flight
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ConfirmationPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen hero-gradient flex items-center justify-center">
          <div className="spinner" style={{ width: 40, height: 40 }} />
        </div>
      }
    >
      <ConfirmationContent />
    </Suspense>
  );
}
