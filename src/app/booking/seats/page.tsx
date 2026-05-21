'use client';

import { useEffect, useState, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useFlightStore } from '@/store/useFlightStore';
import { useUserStore } from '@/store/useUserStore';
import type { Seat, Flight } from '@/types/database';
import { SeatMap } from '@/components/SeatMap';

function SeatsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { selectedFlight, setSelectedFlight, selectedSeat, setSelectedSeat, setCurrentStep } = useFlightStore();
  const { user } = useUserStore();
  const [seats, setSeats] = useState<Seat[]>([]);
  const [flight, setFlight] = useState<Flight | null>(selectedFlight);
  const [loading, setLoading] = useState(true);

  const flightId = searchParams.get('flightId') || selectedFlight?.id || '';
  const passengers = parseInt(searchParams.get('passengers') || '1');

  // Fetch flight details if not in store
  useEffect(() => {
    if (!flight && flightId) {
      const fetchFlight = async () => {
        const supabase = createClient();
        const { data } = await supabase
          .from('flights')
          .select('*')
          .eq('id', flightId)
          .single();
        if (data) {
          setFlight(data);
          setSelectedFlight(data);
        }
      };
      fetchFlight();
    }
  }, [flight, flightId, setSelectedFlight]);

  // Fetch seats
  useEffect(() => {
    if (!flightId) return;

    const fetchSeats = async () => {
      setLoading(true);
      const supabase = createClient();
      const { data } = await supabase
        .from('seats')
        .select('*')
        .eq('flight_id', flightId)
        .order('seat_number', { ascending: true });

      if (data) setSeats(data);
      setLoading(false);
    };

    fetchSeats();
  }, [flightId]);

  // Subscribe to Supabase Realtime for live seat updates
  useEffect(() => {
    if (!flightId) return;

    const supabase = createClient();
    const channel = supabase
      .channel(`seats-${flightId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'seats',
          filter: `flight_id=eq.${flightId}`,
        },
        (payload) => {
          const updatedSeat = payload.new as Seat;
          setSeats((prev) =>
            prev.map((s) => (s.id === updatedSeat.id ? updatedSeat : s))
          );
          // If someone else booked our selected seat, deselect it
          if (selectedSeat?.id === updatedSeat.id && !updatedSeat.is_available) {
            setSelectedSeat(null);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [flightId, selectedSeat?.id, setSelectedSeat]);

  const handleSeatSelect = useCallback(
    (seat: Seat) => {
      if (!seat.is_available) return;
      // Optimistic selection — mark in store before Supabase confirms
      setSelectedSeat(seat.id === selectedSeat?.id ? null : seat);
    },
    [selectedSeat?.id, setSelectedSeat]
  );

  const handleContinue = () => {
    if (!selectedSeat || !user) return;
    setCurrentStep('passenger-details');
    router.push(`/booking/details?flightId=${flightId}&seatId=${selectedSeat.id}&passengers=${passengers}`);
  };

  if (!flightId) {
    return (
      <div className="min-h-screen hero-gradient flex items-center justify-center">
        <div className="text-center">
          <p className="text-surface-400 mb-4">No flight selected</p>
          <button onClick={() => router.push('/')} className="text-primary-400 hover:text-primary-300">
            Go to Search
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen hero-gradient">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Header */}
        <div className="mb-8 animate-fade-in">
          <button
            onClick={() => router.back()}
            className="text-surface-400 hover:text-white text-sm mb-4 flex items-center gap-1 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Results
          </button>

          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h1 className="text-3xl font-bold text-white mb-1">Select Your Seat</h1>
              {flight && (
                <p className="text-surface-400">
                  Flight {flight.flight_no} · {flight.origin} → {flight.destination}
                </p>
              )}
            </div>

            {/* Live indicator */}
            <div className="flex items-center gap-2 glass-card-light rounded-full px-4 py-2">
              <div className="w-2 h-2 rounded-full bg-green-500 pulse-dot" />
              <span className="text-xs text-surface-300 font-medium">Live Updates</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Seat Map */}
          <div className="lg:col-span-2">
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <div className="spinner" style={{ width: 40, height: 40 }} />
              </div>
            ) : (
              <SeatMap
                seats={seats}
                selectedSeat={selectedSeat}
                onSeatSelect={handleSeatSelect}
              />
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* Legend */}
            <div className="glass-card rounded-xl p-5">
              <h3 className="text-sm font-semibold text-white mb-4">Seat Legend</h3>
              <div className="space-y-3">
                {[
                  { cls: 'seat-available', label: 'Available' },
                  { cls: 'seat-selected', label: 'Selected' },
                  { cls: 'seat-occupied', label: 'Occupied' },
                ].map((item) => (
                  <div key={item.cls} className="flex items-center gap-3">
                    <div className={`w-6 h-6 rounded ${item.cls}`} />
                    <span className="text-surface-300 text-sm">{item.label}</span>
                  </div>
                ))}
              </div>

              <div className="mt-4 pt-4 border-t border-surface-700/50">
                <h4 className="text-xs font-semibold text-surface-400 uppercase tracking-wider mb-3">Class Zones</h4>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-yellow-500/50" />
                    <span className="text-surface-300 text-xs">First Class (Rows 1-2)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-blue-500/50" />
                    <span className="text-surface-300 text-xs">Business (Rows 3-5)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-surface-500/50" />
                    <span className="text-surface-300 text-xs">Economy (Rows 6-20)</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Selected Seat Info */}
            {selectedSeat && flight && (
              <div className="glass-card rounded-xl p-5 animate-fade-in">
                <h3 className="text-sm font-semibold text-white mb-4">Selection Summary</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-surface-400 text-sm">Seat</span>
                    <span className="text-white font-semibold">{selectedSeat.seat_number}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-surface-400 text-sm">Class</span>
                    <span className="text-white capitalize">{selectedSeat.class}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-surface-400 text-sm">Base Fare</span>
                    <span className="text-white">₹{flight.base_price.toLocaleString('en-IN')}</span>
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
                      ₹{(flight.base_price + selectedSeat.extra_fee).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Continue Button */}
            <button
              onClick={handleContinue}
              disabled={!selectedSeat}
              className="w-full py-4 bg-gradient-to-r from-primary-600 to-accent-600 hover:from-primary-500 hover:to-accent-500 text-white font-semibold rounded-xl transition-all shadow-lg shadow-primary-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {selectedSeat ? 'Continue to Passenger Details' : 'Select a Seat to Continue'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SeatsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen hero-gradient flex items-center justify-center">
          <div className="spinner" style={{ width: 40, height: 40 }} />
        </div>
      }
    >
      <SeatsContent />
    </Suspense>
  );
}
