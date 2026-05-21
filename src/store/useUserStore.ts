import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Booking } from '@/types/database';
import type { User } from '@supabase/supabase-js';

interface UserStoreState {
  user: User | null;
  cachedBookings: Booking[];
  isLoading: boolean;
}

interface UserStoreActions {
  setUser: (user: User | null) => void;
  setCachedBookings: (bookings: Booking[]) => void;
  addBooking: (booking: Booking) => void;
  updateBookingStatus: (bookingId: string, status: Booking['status']) => void;
  setLoading: (loading: boolean) => void;
  resetStore: () => void;
}

type UserStore = UserStoreState & UserStoreActions;

const initialState: UserStoreState = {
  user: null,
  cachedBookings: [],
  isLoading: true,
};

export const useUserStore = create<UserStore>()(
  persist(
    (set) => ({
      ...initialState,

      setUser: (user) => set({ user }),

      setCachedBookings: (bookings) => set({ cachedBookings: bookings }),

      addBooking: (booking) =>
        set((state) => ({
          cachedBookings: [booking, ...state.cachedBookings],
        })),

      updateBookingStatus: (bookingId, status) =>
        set((state) => ({
          cachedBookings: state.cachedBookings.map((b) =>
            b.id === bookingId ? { ...b, status } : b
          ),
        })),

      setLoading: (loading) => set({ isLoading: loading }),

      resetStore: () => set(initialState),
    }),
    {
      name: 'user-store',
      // Only persist the session token (user ID), not the full user object or bookings
      partialize: (state) => ({
        user: state.user
          ? { id: state.user.id, email: state.user.email }
          : null,
      }),
    }
  )
);
