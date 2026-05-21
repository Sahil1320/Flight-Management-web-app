'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useUserStore } from '@/store/useUserStore';
import { useRouter } from 'next/navigation';
import type { Booking, Flight, Seat } from '@/types/database';
import { format, differenceInMinutes } from 'date-fns';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { RescheduleModal } from '@/components/RescheduleModal';

interface BookingWithDetails extends Booking {
  flight: Flight;
  seat: Seat;
}

export default function BookingsPage() {
  const { user } = useUserStore();
  const router = useRouter();
  const [bookings, setBookings] = useState<BookingWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelLoading, setCancelLoading] = useState<string | null>(null);
  const [cancelDialogBooking, setCancelDialogBooking] = useState<BookingWithDetails | null>(null);
  const [rescheduleBooking, setRescheduleBooking] = useState<BookingWithDetails | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    fetchBookings();
  }, [user]);

  const fetchBookings = async () => {
    setLoading(true);
    const supabase = createClient();

    const { data, error: fetchError } = await supabase
      .from('bookings')
      .select(`
        *,
        flight:flights(*),
        seat:seats(*)
      `)
      .order('booked_at', { ascending: false });

    if (fetchError) {
      setError(fetchError.message);
    } else if (data) {
      // Transform the data - Supabase returns joined data as objects
      const transformed = data.map((b) => ({
        ...b,
        flight: b.flight as unknown as Flight,
        seat: b.seat as unknown as Seat,
      }));
      setBookings(transformed);
    }
    setLoading(false);
  };

  const handleCancel = async (booking: BookingWithDetails) => {
    if (!user) return;
    setCancelLoading(booking.id);
    setError('');

    const supabase = createClient();
    const { data, error: rpcError } = await supabase.rpc('cancel_booking', {
      p_booking_id: booking.id,
      p_user_id: user.id,
    });

    if (rpcError) {
      setError(rpcError.message);
      setCancelLoading(null);
      setCancelDialogBooking(null);
      return;
    }

    const result = data as { success: boolean; error?: string };

    if (!result.success) {
      setError(result.error || 'Failed to cancel booking');
      setCancelLoading(null);
      setCancelDialogBooking(null);
      return;
    }

    // Refresh bookings
    await fetchBookings();
    setCancelLoading(null);
    setCancelDialogBooking(null);
  };

  const canCancel = (booking: BookingWithDetails) => {
    if (booking.status === 'cancelled') return false;
    const departure = new Date(booking.flight.departs_at);
    const hoursUntilDeparture = differenceInMinutes(departure, new Date()) / 60;
    return hoursUntilDeparture > 2;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'confirmed':
        return <span className="badge badge-confirmed">Confirmed</span>;
      case 'rescheduled':
        return <span className="badge badge-rescheduled">Rescheduled</span>;
      case 'cancelled':
        return <span className="badge badge-cancelled">Cancelled</span>;
      default:
        return <span className="badge">{status}</span>;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen hero-gradient flex items-center justify-center">
        <div className="text-center">
          <div className="spinner mx-auto mb-4" style={{ width: 40, height: 40 }} />
          <p className="text-surface-400">Loading your bookings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen hero-gradient">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-8 animate-fade-in">
          <h1 className="text-3xl font-bold text-white mb-2">My Bookings</h1>
          <p className="text-surface-400">
            {bookings.length} {bookings.length === 1 ? 'booking' : 'bookings'} found
          </p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-6 py-4 text-red-400 mb-6 animate-fade-in">
            {error}
          </div>
        )}

        {bookings.length === 0 ? (
          <div className="glass-card rounded-2xl p-12 text-center animate-fade-in">
            <div className="text-5xl mb-4">✈️</div>
            <h2 className="text-xl font-semibold text-white mb-2">No bookings yet</h2>
            <p className="text-surface-400 mb-6">Start by searching for your next flight</p>
            <button
              onClick={() => router.push('/')}
              className="px-6 py-3 bg-gradient-to-r from-primary-600 to-accent-600 text-white font-medium rounded-xl hover:from-primary-500 hover:to-accent-500 transition-all"
            >
              Search Flights
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking, index) => (
              <div
                key={booking.id}
                className={`glass-card rounded-xl p-6 transition-all animate-fade-in ${
                  booking.status === 'cancelled' ? 'opacity-60' : 'hover:border-primary-500/20'
                }`}
                style={{ animationDelay: `${index * 80}ms` }}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Booking Info */}
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3 flex-wrap">
                      <span className="text-xs font-semibold bg-primary-500/20 text-primary-400 px-2.5 py-1 rounded-full border border-primary-500/30">
                        {booking.flight.flight_no}
                      </span>
                      {getStatusBadge(booking.status)}
                      <span className="text-xs text-surface-500 font-mono">
                        PNR: {booking.pnr_code}
                      </span>
                    </div>

                    <div className="flex items-center gap-4 mb-2">
                      <div>
                        <p className="text-xl font-bold text-white">
                          {format(new Date(booking.flight.departs_at), 'HH:mm')}
                        </p>
                        <p className="text-xs text-surface-400">{booking.flight.origin}</p>
                      </div>

                      <div className="flex-1 flex flex-col items-center px-2">
                        <div className="w-full h-px bg-gradient-to-r from-transparent via-surface-500 to-transparent relative">
                          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-surface-500 text-xs">
                            ✈
                          </div>
                        </div>
                      </div>

                      <div>
                        <p className="text-xl font-bold text-white">
                          {format(new Date(booking.flight.arrives_at), 'HH:mm')}
                        </p>
                        <p className="text-xs text-surface-400">{booking.flight.destination}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 text-xs text-surface-500">
                      <span>{format(new Date(booking.flight.departs_at), 'EEE, MMM d, yyyy')}</span>
                      <span>·</span>
                      <span>Seat {booking.seat.seat_number}</span>
                      <span>·</span>
                      <span className="capitalize">{booking.seat.class}</span>
                    </div>
                  </div>

                  {/* Price & Actions */}
                  <div className="lg:text-right lg:border-l lg:border-surface-700/50 lg:pl-6">
                    <p className="text-xl font-bold text-white mb-3">
                      ₹{Number(booking.total_price).toLocaleString('en-IN')}
                    </p>

                    {booking.status !== 'cancelled' && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => setRescheduleBooking(booking)}
                          className="px-4 py-2 text-xs font-medium text-primary-400 border border-primary-500/30 rounded-lg hover:bg-primary-500/10 transition-all"
                        >
                          Reschedule
                        </button>
                        <button
                          onClick={() => setCancelDialogBooking(booking)}
                          disabled={!canCancel(booking) || cancelLoading === booking.id}
                          className="px-4 py-2 text-xs font-medium text-red-400 border border-red-500/30 rounded-lg hover:bg-red-500/10 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                          title={
                            !canCancel(booking)
                              ? 'Cannot cancel within 2 hours of departure'
                              : ''
                          }
                        >
                          {cancelLoading === booking.id ? 'Cancelling...' : 'Cancel'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Cancel Confirmation Dialog */}
      {cancelDialogBooking && (
        <ConfirmDialog
          title="Cancel Booking"
          message={`Are you sure you want to cancel your booking for flight ${cancelDialogBooking.flight.flight_no} (${cancelDialogBooking.flight.origin} → ${cancelDialogBooking.flight.destination})? This action cannot be undone.`}
          confirmText="Yes, Cancel Booking"
          confirmVariant="danger"
          isLoading={cancelLoading === cancelDialogBooking.id}
          onConfirm={() => handleCancel(cancelDialogBooking)}
          onCancel={() => setCancelDialogBooking(null)}
        />
      )}

      {/* Reschedule Modal */}
      {rescheduleBooking && (
        <RescheduleModal
          booking={rescheduleBooking}
          onClose={() => setRescheduleBooking(null)}
          onSuccess={() => {
            setRescheduleBooking(null);
            fetchBookings();
          }}
        />
      )}
    </div>
  );
}
