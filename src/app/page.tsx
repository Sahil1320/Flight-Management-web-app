'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFlightStore } from '@/store/useFlightStore';
import { AIRPORTS } from '@/types/database';

export default function HomePage() {
  const router = useRouter();
  const { searchQuery, setSearchQuery, setCurrentStep } = useFlightStore();
  const [isSearching, setIsSearching] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.origin || !searchQuery.destination || !searchQuery.date) return;
    setIsSearching(true);
    setCurrentStep('results');
    const params = new URLSearchParams({
      origin: searchQuery.origin,
      destination: searchQuery.destination,
      date: searchQuery.date,
      passengers: searchQuery.passengers.toString(),
    });
    router.push(`/flights?${params.toString()}`);
  };

  return (
    <div className="min-h-screen hero-gradient">
      {/* Hero Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-16">
        <div className="text-center mb-16 animate-fade-in">
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold mb-6">
            <span className="gradient-text">Fly Beyond</span>
            <br />
            <span className="text-white">Boundaries</span>
          </h1>
          <p className="text-surface-400 text-lg sm:text-xl max-w-2xl mx-auto leading-relaxed">
            Search, compare, and book flights with an intuitive experience.
            Real-time seat selection and seamless booking management.
          </p>
        </div>

        {/* Search Card */}
        <div className="max-w-4xl mx-auto animate-fade-in">
          <form onSubmit={handleSearch}>
            <div className="glass-card rounded-2xl p-6 sm:p-8 shadow-2xl shadow-primary-500/5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                {/* Origin */}
                <div className="space-y-2">
                  <label htmlFor="origin" className="text-xs font-semibold text-surface-400 uppercase tracking-wider">
                    From
                  </label>
                  <select
                    id="origin"
                    value={searchQuery.origin}
                    onChange={(e) => setSearchQuery({ origin: e.target.value })}
                    className="w-full bg-surface-800/50 border border-surface-600/50 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500/50 transition-all appearance-none cursor-pointer"
                    required
                  >
                    <option value="">Select Origin</option>
                    {AIRPORTS.filter((a) => a.code !== searchQuery.destination).map((airport) => (
                      <option key={airport.code} value={airport.code}>
                        {airport.city} ({airport.code})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Destination */}
                <div className="space-y-2">
                  <label htmlFor="destination" className="text-xs font-semibold text-surface-400 uppercase tracking-wider">
                    To
                  </label>
                  <select
                    id="destination"
                    value={searchQuery.destination}
                    onChange={(e) => setSearchQuery({ destination: e.target.value })}
                    className="w-full bg-surface-800/50 border border-surface-600/50 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500/50 transition-all appearance-none cursor-pointer"
                    required
                  >
                    <option value="">Select Destination</option>
                    {AIRPORTS.filter((a) => a.code !== searchQuery.origin).map((airport) => (
                      <option key={airport.code} value={airport.code}>
                        {airport.city} ({airport.code})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Date */}
                <div className="space-y-2">
                  <label htmlFor="date" className="text-xs font-semibold text-surface-400 uppercase tracking-wider">
                    Date
                  </label>
                  <input
                    id="date"
                    type="date"
                    value={searchQuery.date}
                    onChange={(e) => setSearchQuery({ date: e.target.value })}
                    min={new Date().toISOString().split('T')[0]}
                    className="w-full bg-surface-800/50 border border-surface-600/50 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500/50 transition-all [color-scheme:dark]"
                    required
                  />
                </div>

                {/* Passengers */}
                <div className="space-y-2">
                  <label htmlFor="passengers" className="text-xs font-semibold text-surface-400 uppercase tracking-wider">
                    Passengers
                  </label>
                  <select
                    id="passengers"
                    value={searchQuery.passengers}
                    onChange={(e) => setSearchQuery({ passengers: parseInt(e.target.value) })}
                    className="w-full bg-surface-800/50 border border-surface-600/50 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500/50 transition-all appearance-none cursor-pointer"
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? 'Passenger' : 'Passengers'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Search Button */}
              <button
                type="submit"
                disabled={isSearching || !searchQuery.origin || !searchQuery.destination || !searchQuery.date}
                className="w-full py-4 bg-gradient-to-r from-primary-600 to-accent-600 hover:from-primary-500 hover:to-accent-500 text-white font-semibold rounded-xl transition-all shadow-lg shadow-primary-500/25 hover:shadow-primary-500/40 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isSearching ? (
                  <>
                    <div className="spinner" />
                    Searching...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    Search Flights
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Feature Cards */}
        <div className="max-w-5xl mx-auto mt-20 grid grid-cols-1 sm:grid-cols-3 gap-6">
          {[
            {
              icon: '🎯',
              title: 'Interactive Seats',
              desc: 'Visual seat map with real-time availability updates',
            },
            {
              icon: '⚡',
              title: 'Instant Booking',
              desc: 'Secure your seat in seconds with our streamlined flow',
            },
            {
              icon: '🔄',
              title: 'Flexible Changes',
              desc: 'Reschedule or cancel bookings with just a few clicks',
            },
          ].map((feature, i) => (
            <div
              key={i}
              className="glass-card-light rounded-xl p-6 text-center hover:border-primary-500/20 transition-all group"
            >
              <div className="text-3xl mb-3 group-hover:scale-110 transition-transform">
                {feature.icon}
              </div>
              <h3 className="text-white font-semibold mb-2">{feature.title}</h3>
              <p className="text-surface-400 text-sm">{feature.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
