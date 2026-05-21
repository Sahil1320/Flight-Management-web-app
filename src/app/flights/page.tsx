'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useFlightStore } from '@/store/useFlightStore';
import { useUserStore } from '@/store/useUserStore';
import type { Flight } from '@/types/database';
import { AIRPORTS } from '@/types/database';
import { format, differenceInMinutes } from 'date-fns';

function FlightsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { setSelectedFlight, setCurrentStep } = useFlightStore();
  const { user } = useUserStore();
  const [flights, setFlights] = useState<Flight[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showingAlternates, setShowingAlternates] = useState(false);

  const origin = searchParams.get('origin') || '';
  const destination = searchParams.get('destination') || '';
  const date = searchParams.get('date') || '';
  const passengers = parseInt(searchParams.get('passengers') || '1');

  const originAirport = AIRPORTS.find((a) => a.code === origin);
  const destAirport = AIRPORTS.find((a) => a.code === destination);

  useEffect(() => {
    const fetchFlights = async () => {
      setLoading(true);
      const supabase = createClient();

      // Create date range for the selected date
      const startDate = new Date(date);
      startDate.setHours(0, 0, 0, 0);
      const endDate = new Date(date);
      endDate.setDate(endDate.getDate() + 1);
      endDate.setHours(0, 0, 0, 0);

      const { data, error: fetchError } = await supabase
        .from('flights')
        .select('*')
        .eq('origin', origin)
        .eq('destination', destination)
        .gte('departs_at', startDate.toISOString())
        .lt('departs_at', endDate.toISOString())
        .eq('status', 'scheduled')
        .order('departs_at', { ascending: true });

      if (fetchError) {
        setError(fetchError.message);
      } else {
        // If no flights on exact date, show all flights on this route
        if (!data || data.length === 0) {
          const { data: allFlights, error: allError } = await supabase
            .from('flights')
            .select('*')
            .eq('origin', origin)
            .eq('destination', destination)
            .eq('status', 'scheduled')
            .gte('departs_at', new Date().toISOString())
            .order('departs_at', { ascending: true });

          if (allError) {
            setError(allError.message);
          } else {
            setFlights(allFlights || []);
            setShowingAlternates((allFlights || []).length > 0);
          }
        } else {
          setFlights(data);
          setShowingAlternates(false);
        }
      }
      setLoading(false);
    };

    if (origin && destination) {
      fetchFlights();
    }
  }, [origin, destination, date]);

  const handleSelectFlight = (flight: Flight) => {
    if (!user) {
      router.push('/auth/login');
      return;
    }
    setSelectedFlight(flight);
    setCurrentStep('seats');
    router.push(`/booking/seats?flightId=${flight.id}&passengers=${passengers}`);
  };

  const getDuration = (depart: string, arrive: string) => {
    const mins = differenceInMinutes(new Date(arrive), new Date(depart));
    const hours = Math.floor(mins / 60);
    const remainingMins = mins % 60;
    return `${hours}h ${remainingMins}m`;
  };

  return (
    <div className="min-h-screen hero-gradient">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Header */}
        <div className="mb-8 animate-fade-in">
          <button
            onClick={() => router.push('/')}
            className="text-surface-400 hover:text-white text-sm mb-4 flex items-center gap-1 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Search
          </button>
          <h1 className="text-3xl font-bold text-white mb-2">
            {originAirport?.city || origin} → {destAirport?.city || destination}
          </h1>
          <p className="text-surface-400">
            {date ? format(new Date(date + 'T00:00:00'), 'EEEE, MMMM d, yyyy') : 'All available dates'} · {passengers} {passengers === 1 ? 'passenger' : 'passengers'}
          </p>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="spinner mx-auto mb-4" style={{ width: 40, height: 40 }} />
              <p className="text-surface-400">Searching for flights...</p>
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-6 py-4 text-red-400 mb-6">
            {error}
          </div>
        )}

        {/* Alternate dates banner */}
        {showingAlternates && !loading && flights.length > 0 && (
          <div className="bg-primary-500/10 border border-primary-500/30 rounded-xl px-6 py-4 text-primary-300 mb-6 flex items-center gap-3 animate-fade-in">
            <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-sm">
              No flights found on your selected date. Showing available flights on <strong>alternative dates</strong> for this route.
            </span>
          </div>
        )}

        {/* No Results */}
        {!loading && !error && flights.length === 0 && (
          <div className="glass-card rounded-2xl p-12 text-center">
            <div className="text-5xl mb-4">✈️</div>
            <h2 className="text-xl font-semibold text-white mb-2">No flights found</h2>
            <p className="text-surface-400 mb-6">
              No flights available for this route and date. Try a different date or route.
            </p>
            <button
              onClick={() => router.push('/')}
              className="px-6 py-3 bg-gradient-to-r from-primary-600 to-accent-600 text-white font-medium rounded-xl hover:from-primary-500 hover:to-accent-500 transition-all"
            >
              Search Again
            </button>
          </div>
        )}

        {/* Flight Results */}
        <div className="space-y-4">
          {flights.map((flight, index) => (
            <div
              key={flight.id}
              className="glass-card rounded-xl p-6 hover:border-primary-500/30 transition-all animate-fade-in group"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                {/* Flight Info */}
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-3">
                    <span className="text-xs font-semibold bg-primary-500/20 text-primary-400 px-2.5 py-1 rounded-full border border-primary-500/30">
                      {flight.flight_no}
                    </span>
                    <span className="text-xs text-surface-400">{flight.aircraft_type}</span>
                  </div>

                  <div className="flex items-center gap-4">
                    {/* Departure */}
                    <div className="text-center">
                      <p className="text-2xl font-bold text-white">
                        {format(new Date(flight.departs_at), 'HH:mm')}
                      </p>
                      <p className="text-xs text-surface-400 font-medium">{flight.origin}</p>
                    </div>

                    {/* Duration */}
                    <div className="flex-1 flex flex-col items-center px-4">
                      <p className="text-xs text-surface-500 mb-1">
                        {getDuration(flight.departs_at, flight.arrives_at)}
                      </p>
                      <div className="w-full h-px bg-gradient-to-r from-transparent via-surface-500 to-transparent relative">
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-surface-500 text-xs">
                          ✈
                        </div>
                      </div>
                      <p className="text-xs text-surface-500 mt-1">Non-stop</p>
                    </div>

                    {/* Arrival */}
                    <div className="text-center">
                      <p className="text-2xl font-bold text-white">
                        {format(new Date(flight.arrives_at), 'HH:mm')}
                      </p>
                      <p className="text-xs text-surface-400 font-medium">{flight.destination}</p>
                    </div>
                  </div>

                  <p className="text-xs text-surface-500 mt-2">
                    {format(new Date(flight.departs_at), 'EEE, MMM d, yyyy')}
                  </p>
                </div>

                {/* Price & Book */}
                <div className="lg:text-right lg:border-l lg:border-surface-700/50 lg:pl-6 lg:ml-4">
                  <div className="mb-3">
                    <p className="text-xs text-surface-400">From</p>
                    <p className="text-3xl font-bold text-white">
                      ₹{flight.base_price.toLocaleString('en-IN')}
                    </p>
                    <p className="text-xs text-surface-500">per person</p>
                  </div>
                  <button
                    onClick={() => handleSelectFlight(flight)}
                    className="w-full lg:w-auto px-8 py-3 bg-gradient-to-r from-primary-600 to-accent-600 hover:from-primary-500 hover:to-accent-500 text-white font-semibold rounded-xl transition-all shadow-lg shadow-primary-500/20 group-hover:shadow-primary-500/30"
                  >
                    Select Flight
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function FlightsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen hero-gradient flex items-center justify-center">
          <div className="spinner" style={{ width: 40, height: 40 }} />
        </div>
      }
    >
      <FlightsContent />
    </Suspense>
  );
}
