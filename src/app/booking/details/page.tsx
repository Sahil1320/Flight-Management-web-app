'use client';

import { useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useFlightStore } from '@/store/useFlightStore';
import { useUserStore } from '@/store/useUserStore';
import { isDomesticFlight } from '@/types/database';
import { v4 as uuidv4 } from 'uuid';

function DetailsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const {
    selectedFlight,
    selectedSeat,
    passengerForms,
    updatePassengerForm,
    setConfirmedBooking,
    setCurrentStep,
  } = useFlightStore();
  const { user } = useUserStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const flightId = searchParams.get('flightId') || selectedFlight?.id || '';
  const seatId = searchParams.get('seatId') || selectedSeat?.id || '';

  // Determine if flight is domestic (within India) — passport NOT required
  const domestic = selectedFlight
    ? isDomesticFlight(selectedFlight.origin, selectedFlight.destination)
    : true; // default to domestic since all airports are Indian

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedFlight || !selectedSeat) {
      setError('Missing booking data. Please go back and select a flight and seat.');
      return;
    }

    setLoading(true);
    setError('');

    const supabase = createClient();
    const pnrCode = `SKY${uuidv4().slice(0, 6).toUpperCase()}`;
    const totalPrice = selectedFlight.base_price + selectedSeat.extra_fee;
    const passenger = passengerForms[0];

    // For domestic flights, passport is optional — send empty string if not provided
    const passportNo = domestic ? (passenger.passport_no || '') : passenger.passport_no;

    try {
      // Try RPC first (atomic, race-condition safe)
      const { data: rpcData, error: rpcError } = await supabase.rpc('reserve_seat', {
        p_seat_id: seatId,
        p_flight_id: flightId,
        p_user_id: user.id,
        p_total_price: totalPrice,
        p_pnr_code: pnrCode,
        p_passenger_name: passenger.full_name,
        p_passport_no: passportNo,
        p_nationality: passenger.nationality,
        p_dob: passenger.dob,
      });

      if (!rpcError && rpcData && rpcData.success) {
        // RPC worked — go to confirmation
        setConfirmedBooking(rpcData.booking_id, rpcData.pnr_code);
        setCurrentStep('confirmation');
        router.push(`/booking/confirmation?bookingId=${rpcData.booking_id}&pnr=${rpcData.pnr_code}`);
        return;
      }

      // If RPC failed (function doesn't exist, etc.), fall back to direct inserts
      console.warn('RPC failed, falling back to direct inserts:', rpcError?.message || rpcData?.error);

      // Step 1: Check seat availability
      const { data: seatCheck } = await supabase
        .from('seats')
        .select('is_available')
        .eq('id', seatId)
        .single();

      if (!seatCheck || !seatCheck.is_available) {
        setError('This seat is no longer available. Please go back and select another seat.');
        setLoading(false);
        return;
      }

      // Step 2: Mark seat as unavailable
      await supabase
        .from('seats')
        .update({ is_available: false })
        .eq('id', seatId);

      // Step 3: Create booking
      const { data: bookingData, error: bookingError } = await supabase
        .from('bookings')
        .insert({
          user_id: user.id,
          flight_id: flightId,
          seat_id: seatId,
          total_price: totalPrice,
          pnr_code: pnrCode,
          status: 'confirmed',
        })
        .select()
        .single();

      if (bookingError) {
        setError('Failed to create booking: ' + bookingError.message);
        // Revert seat
        await supabase.from('seats').update({ is_available: true }).eq('id', seatId);
        setLoading(false);
        return;
      }

      // Step 4: Create passenger record
      await supabase.from('passengers').insert({
        booking_id: bookingData.id,
        full_name: passenger.full_name,
        passport_no: passportNo || null,
        nationality: passenger.nationality,
        dob: passenger.dob,
      });

      // Success — go to confirmation
      setConfirmedBooking(bookingData.id, pnrCode);
      setCurrentStep('confirmation');
      router.push(`/booking/confirmation?bookingId=${bookingData.id}&pnr=${pnrCode}`);

    } catch (err) {
      console.error('Booking error:', err);
      setError('An unexpected error occurred. Please try again.');
      setLoading(false);
    }
  };

  if (!selectedFlight || !selectedSeat) {
    return (
      <div className="min-h-screen hero-gradient flex items-center justify-center">
        <div className="text-center">
          <p className="text-surface-400 mb-4">Please select a flight and seat first</p>
          <button onClick={() => router.push('/')} className="text-primary-400 hover:text-primary-300">
            Go to Search
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen hero-gradient">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Header */}
        <div className="mb-8 animate-fade-in">
          <button
            onClick={() => router.back()}
            className="text-surface-400 hover:text-white text-sm mb-4 flex items-center gap-1 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Seat Selection
          </button>
          <h1 className="text-3xl font-bold text-white mb-1">Passenger Details</h1>
          <p className="text-surface-400">
            Flight {selectedFlight.flight_no} · Seat {selectedSeat.seat_number}
          </p>
        </div>

        {/* Domestic flight banner */}
        {domestic && (
          <div className="bg-green-500/10 border border-green-500/30 rounded-xl px-5 py-3.5 mb-6 flex items-center gap-3 animate-fade-in">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center">
              <svg className="w-4 h-4 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div>
              <p className="text-green-300 text-sm font-medium">Domestic Flight — Passport Not Required</p>
              <p className="text-green-400/70 text-xs mt-0.5">
                This is a domestic flight within India. You can use Aadhaar or any govt. ID instead of a passport.
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Form */}
          <div className="lg:col-span-2">
            <form onSubmit={handleSubmit} id="booking-form">
              <div className="glass-card rounded-2xl p-6">
                <h2 className="text-lg font-semibold text-white mb-6">Primary Passenger</h2>

                {error && (
                  <div className="bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3 text-red-400 text-sm mb-6">
                    {error}
                  </div>
                )}

                <div className="space-y-5">
                  <div className="space-y-2">
                    <label htmlFor="full-name" className="text-xs font-semibold text-surface-400 uppercase tracking-wider">
                      Full Name (as on {domestic ? 'Aadhaar / Govt. ID' : 'Passport'})
                    </label>
                    <input
                      id="full-name"
                      type="text"
                      value={passengerForms[0].full_name}
                      onChange={(e) => updatePassengerForm(0, { full_name: e.target.value })}
                      className="w-full bg-surface-800/50 border border-surface-600/50 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500/50 transition-all placeholder:text-surface-500"
                      placeholder="John Doe"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="passport-no" className="text-xs font-semibold text-surface-400 uppercase tracking-wider flex items-center gap-2">
                      {domestic ? 'Passport / Aadhaar Number' : 'Passport Number'}
                      {domestic && (
                        <span className="text-[10px] font-normal bg-surface-700/50 text-surface-400 px-2 py-0.5 rounded-full normal-case tracking-normal">
                          Optional
                        </span>
                      )}
                    </label>
                    <input
                      id="passport-no"
                      type="text"
                      value={passengerForms[0].passport_no}
                      onChange={(e) => updatePassengerForm(0, { passport_no: e.target.value })}
                      className="w-full bg-surface-800/50 border border-surface-600/50 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500/50 transition-all placeholder:text-surface-500"
                      placeholder={domestic ? 'Passport or Aadhaar (optional)' : 'A12345678'}
                      required={!domestic}
                    />
                    {domestic && (
                      <p className="text-xs text-surface-500">
                        Not required for domestic flights within India
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="space-y-2">
                      <label htmlFor="nationality" className="text-xs font-semibold text-surface-400 uppercase tracking-wider">
                        Nationality
                      </label>
                      <input
                        id="nationality"
                        type="text"
                        value={passengerForms[0].nationality}
                        onChange={(e) => updatePassengerForm(0, { nationality: e.target.value })}
                        className="w-full bg-surface-800/50 border border-surface-600/50 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500/50 transition-all placeholder:text-surface-500"
                        placeholder="Indian"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <label htmlFor="dob" className="text-xs font-semibold text-surface-400 uppercase tracking-wider">
                        Date of Birth
                      </label>
                      <input
                        id="dob"
                        type="date"
                        value={passengerForms[0].dob}
                        onChange={(e) => updatePassengerForm(0, { dob: e.target.value })}
                        className="w-full bg-surface-800/50 border border-surface-600/50 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500/50 transition-all [color-scheme:dark]"
                        required
                      />
                    </div>
                  </div>
                </div>
              </div>
            </form>
          </div>

          {/* Summary */}
          <div className="space-y-4">
            <div className="glass-card rounded-xl p-5">
              <h3 className="text-sm font-semibold text-white mb-4">Booking Summary</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-surface-400 text-sm">Flight</span>
                  <span className="text-white font-medium">{selectedFlight.flight_no}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-surface-400 text-sm">Route</span>
                  <span className="text-white">{selectedFlight.origin} → {selectedFlight.destination}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-surface-400 text-sm">Type</span>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${domestic ? 'bg-green-500/20 text-green-400 border border-green-500/30' : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'}`}>
                    {domestic ? '🇮🇳 Domestic' : '🌍 International'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-surface-400 text-sm">Seat</span>
                  <span className="text-white">{selectedSeat.seat_number} ({selectedSeat.class})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-surface-400 text-sm">Base Fare</span>
                  <span className="text-white">₹{selectedFlight.base_price.toLocaleString('en-IN')}</span>
                </div>
                {selectedSeat.extra_fee > 0 && (
                  <div className="flex justify-between">
                    <span className="text-surface-400 text-sm">Seat Fee</span>
                    <span className="text-white">₹{selectedSeat.extra_fee.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="border-t border-surface-700/50 pt-3 flex justify-between">
                  <span className="text-white font-semibold">Total</span>
                  <span className="text-xl font-bold gradient-text">
                    ₹{(selectedFlight.base_price + selectedSeat.extra_fee).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="submit"
              form="booking-form"
              disabled={loading}
              className="w-full py-4 bg-gradient-to-r from-primary-600 to-accent-600 hover:from-primary-500 hover:to-accent-500 text-white font-semibold rounded-xl transition-all shadow-lg shadow-primary-500/25 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="spinner" />
                  Booking...
                </>
              ) : (
                'Confirm Booking'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen hero-gradient flex items-center justify-center">
          <div className="spinner" style={{ width: 40, height: 40 }} />
        </div>
      }
    >
      <DetailsContent />
    </Suspense>
  );
}
