import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { SearchQuery, BookingStep, PassengerFormData, Flight, Seat } from '@/types/database';

interface FlightStoreState {
  // Search
  searchQuery: SearchQuery;
  // Selected flight
  selectedFlight: Flight | null;
  // Selected seat
  selectedSeat: Seat | null;
  // Booking step
  currentStep: BookingStep;
  // Passenger form data
  passengerForms: PassengerFormData[];
  // Booking ID after confirmation
  confirmedBookingId: string | null;
  confirmedPnr: string | null;
}

interface FlightStoreActions {
  setSearchQuery: (query: Partial<SearchQuery>) => void;
  setSelectedFlight: (flight: Flight | null) => void;
  setSelectedSeat: (seat: Seat | null) => void;
  setCurrentStep: (step: BookingStep) => void;
  setPassengerForms: (forms: PassengerFormData[]) => void;
  updatePassengerForm: (index: number, data: Partial<PassengerFormData>) => void;
  setConfirmedBooking: (bookingId: string, pnr: string) => void;
  resetStore: () => void;
  resetBookingFlow: () => void;
}

type FlightStore = FlightStoreState & FlightStoreActions;

const initialState: FlightStoreState = {
  searchQuery: {
    origin: '',
    destination: '',
    date: '',
    passengers: 1,
  },
  selectedFlight: null,
  selectedSeat: null,
  currentStep: 'search',
  passengerForms: [{ full_name: '', passport_no: '', nationality: '', dob: '' }],
  confirmedBookingId: null,
  confirmedPnr: null,
};

export const useFlightStore = create<FlightStore>()(
  persist(
    (set) => ({
      ...initialState,

      setSearchQuery: (query) =>
        set((state) => ({
          searchQuery: { ...state.searchQuery, ...query },
        })),

      setSelectedFlight: (flight) => set({ selectedFlight: flight }),

      setSelectedSeat: (seat) => set({ selectedSeat: seat }),

      setCurrentStep: (step) => set({ currentStep: step }),

      setPassengerForms: (forms) => set({ passengerForms: forms }),

      updatePassengerForm: (index, data) =>
        set((state) => {
          const forms = [...state.passengerForms];
          forms[index] = { ...forms[index], ...data };
          return { passengerForms: forms };
        }),

      setConfirmedBooking: (bookingId, pnr) =>
        set({ confirmedBookingId: bookingId, confirmedPnr: pnr }),

      resetStore: () => set(initialState),

      resetBookingFlow: () =>
        set({
          selectedFlight: null,
          selectedSeat: null,
          currentStep: 'search',
          passengerForms: [{ full_name: '', passport_no: '', nationality: '', dob: '' }],
          confirmedBookingId: null,
          confirmedPnr: null,
        }),
    }),
    {
      name: 'flight-store',
      // Use partialize to exclude sensitive passport data from localStorage
      partialize: (state) => ({
        searchQuery: state.searchQuery,
        selectedFlight: state.selectedFlight,
        selectedSeat: state.selectedSeat,
        currentStep: state.currentStep,
        // Exclude passport_no from persisted passenger forms
        passengerForms: state.passengerForms.map((p) => ({
          full_name: p.full_name,
          passport_no: '', // Never persist passport numbers
          nationality: p.nationality,
          dob: p.dob,
        })),
        confirmedBookingId: state.confirmedBookingId,
        confirmedPnr: state.confirmedPnr,
      }),
    }
  )
);
