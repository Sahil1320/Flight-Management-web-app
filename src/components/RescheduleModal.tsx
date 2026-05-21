'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useUserStore } from '@/store/useUserStore';
import type { Booking, Flight, Seat } from '@/types/database';
import { format, differenceInMinutes } from 'date-fns';

interface BookingWithDetails extends Booking {
  flight: Flight;
  seat: Seat;
}

interface RescheduleModalProps {
  booking: BookingWithDetails;
  onClose: () => void;
  onSuccess: () => void;
}

export function RescheduleModal({ booking, onClose, onSuccess }: RescheduleModalProps) {
  const { user } = useUserStore();
  const [alternativeFlights, setAlternativeFlights] = useState<Flight[]>([]);
  const [selectedNewFlight, setSelectedNewFlight] = useState<Flight | null>(null);
  const [newSeats, setNewSeats] = useState<Seat[]>([]);
  const [selectedNewSeat, setSelectedNewSeat] = useState<Seat | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState<'flight' | 'seat'>('flight');

  // Fetch alternative flights on same route
  useEffect(() => {
    const fetchFlights = async () => {
      setLoading(true);
      const supabase = createClient();

      const { data } = await supabase
        .from('flights')
        .select('*')
        .eq('origin', booking.flight.origin)
        .eq('destination', booking.flight.destination)
        .eq('status', 'scheduled')
        .neq('id', booking.flight.id)
        .gte('departs_at', new Date().toISOString())
        .order('departs_at', { ascending: true });

      setAlternativeFlights(data || []);
      setLoading(false);
    };

    fetchFlights();
  }, [booking.flight.origin, booking.flight.destination, booking.flight.id]);

  // Fetch seats for selected flight
  useEffect(() => {
    if (!selectedNewFlight) return;

    const fetchSeats = async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from('seats')
        .select('*')
        .eq('flight_id', selectedNewFlight.id)
        .eq('is_available', true)
        .order('seat_number', { ascending: true });

      setNewSeats(data || []);
    };

    fetchSeats();
  }, [selectedNewFlight]);

  const handleSelectFlight = (flight: Flight) => {
    setSelectedNewFlight(flight);
    setSelectedNewSeat(null);
    setStep('seat');
  };

  const calculateFee = () => {
    if (!selectedNewFlight) return 0;
    const priceDiff = selectedNewFlight.base_price - booking.flight.base_price;
    return priceDiff > 0 ? priceDiff : 0;
  };

  const handleReschedule = async () => {
    if (!user || !selectedNewFlight || !selectedNewSeat) return;
    setSubmitting(true);
    setError('');

    const supabase = createClient();
    const fee = calculateFee() + (selectedNewSeat.extra_fee - booking.seat.extra_fee > 0 ? selectedNewSeat.extra_fee - booking.seat.extra_fee : 0);

    const { data, error: rpcError } = await supabase.rpc('reschedule_booking', {
      p_booking_id: booking.id,
      p_user_id: user.id,
      p_new_flight_id: selectedNewFlight.id,
      p_new_seat_id: selectedNewSeat.id,
      p_fee_charged: Math.max(0, fee),
    });

    if (rpcError) {
      setError(rpcError.message);
      setSubmitting(false);
      return;
    }

    const result = data as { success: boolean; error?: string };

    if (!result.success) {
      setError(result.error || 'Failed to reschedule');
      setSubmitting(false);
      return;
    }

    onSuccess();
  };

  const getDuration = (depart: string, arrive: string) => {
    const mins = differenceInMinutes(new Date(arrive), new Date(depart));
    const hours = Math.floor(mins / 60);
    const remainingMins = mins % 60;
    return `${hours}h ${remainingMins}m`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      <div className="relative glass-card rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-hidden animate-fade-in flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-surface-700/50">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-white">Reschedule Booking</h2>
              <p className="text-surface-400 text-sm mt-1">
                {booking.flight.origin} → {booking.flight.destination} · PNR: {booking.pnr_code}
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-surface-400 hover:text-white p-2 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Step indicator */}
          <div className="flex items-center gap-3 mt-4">
            <div className={`flex items-center gap-2 text-xs font-medium ${step === 'flight' ? 'text-primary-400' : 'text-surface-500'}`}>
              <div className={`w-6 h-6 rounded-full flex items-center justify-center ${step === 'flight' ? 'bg-primary-500/20 border border-primary-500/50' : 'bg-surface-700/50'}`}>
                1
              </div>
              Select Flight
            </div>
            <div className="h-px w-8 bg-surface-700" />
            <div className={`flex items-center gap-2 text-xs font-medium ${step === 'seat' ? 'text-primary-400' : 'text-surface-500'}`}>
              <div className={`w-6 h-6 rounded-full flex items-center justify-center ${step === 'seat' ? 'bg-primary-500/20 border border-primary-500/50' : 'bg-surface-700/50'}`}>
                2
              </div>
              Select Seat
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3 text-red-400 text-sm mb-4">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="spinner" style={{ width: 32, height: 32 }} />
            </div>
          ) : step === 'flight' ? (
            <>
              {alternativeFlights.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-surface-400">No alternative flights available on this route</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {alternativeFlights.map((flight) => (
                    <button
                      key={flight.id}
                      onClick={() => handleSelectFlight(flight)}
                      className="w-full glass-card-light rounded-xl p-4 text-left hover:border-primary-500/30 transition-all"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div>
                            <p className="text-sm font-bold text-white">
                              {format(new Date(flight.departs_at), 'HH:mm')}
                            </p>
                            <p className="text-xs text-surface-500">{flight.origin}</p>
                          </div>
                          <span className="text-xs text-surface-500">
                            {getDuration(flight.departs_at, flight.arrives_at)}
                          </span>
                          <div>
                            <p className="text-sm font-bold text-white">
                              {format(new Date(flight.arrives_at), 'HH:mm')}
                            </p>
                            <p className="text-xs text-surface-500">{flight.destination}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-white">
                            ₹{flight.base_price.toLocaleString('en-IN')}
                          </p>
                          <p className="text-xs text-surface-500">
                            {format(new Date(flight.departs_at), 'MMM d')}
                          </p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              <button
                onClick={() => setStep('flight')}
                className="text-surface-400 hover:text-white text-sm mb-4 flex items-center gap-1"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Back to flights
              </button>

              {selectedNewFlight && (
                <div className="glass-card-light rounded-lg p-3 mb-4 text-xs text-surface-300">
                  Selected: {selectedNewFlight.flight_no} · {format(new Date(selectedNewFlight.departs_at), 'MMM d, HH:mm')}
                </div>
              )}

              {newSeats.length === 0 ? (
                <p className="text-surface-400 text-center py-8">No available seats on this flight</p>
              ) : (
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                  {newSeats.map((seat) => (
                    <button
                      key={seat.id}
                      onClick={() => setSelectedNewSeat(seat)}
                      className={`p-3 rounded-lg text-center transition-all ${
                        selectedNewSeat?.id === seat.id
                          ? 'bg-primary-500/30 border-2 border-primary-500'
                          : 'bg-surface-800/50 border border-surface-600/50 hover:border-primary-500/30'
                      }`}
                    >
                      <p className="text-sm font-mono text-white">{seat.seat_number}</p>
                      <p className="text-xs text-surface-400 capitalize">{seat.class}</p>
                      {seat.extra_fee > 0 && (
                        <p className="text-xs text-primary-400">+₹{seat.extra_fee}</p>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        {step === 'seat' && selectedNewSeat && selectedNewFlight && (
          <div className="p-6 border-t border-surface-700/50">
            {calculateFee() > 0 && (
              <div className="flex justify-between text-sm mb-3">
                <span className="text-surface-400">Additional fee</span>
                <span className="text-white font-semibold">
                  +₹{calculateFee().toLocaleString('en-IN')}
                </span>
              </div>
            )}
            <button
              onClick={handleReschedule}
              disabled={submitting}
              className="w-full py-3 bg-gradient-to-r from-primary-600 to-accent-600 hover:from-primary-500 hover:to-accent-500 text-white font-semibold rounded-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <div className="spinner" />
                  Rescheduling...
                </>
              ) : (
                'Confirm Reschedule'
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
