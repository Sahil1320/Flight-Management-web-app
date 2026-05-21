'use client';

import type { Seat } from '@/types/database';
import { useMemo } from 'react';

interface SeatMapProps {
  seats: Seat[];
  selectedSeat: Seat | null;
  onSeatSelect: (seat: Seat) => void;
  userSeatId?: string;
}

interface SeatRow {
  row: number;
  seats: (Seat | null)[];
}

export function SeatMap({ seats, selectedSeat, onSeatSelect, userSeatId }: SeatMapProps) {
  // Parse seats into rows and columns
  const { firstClass, businessClass, economyClass } = useMemo(() => {
    const first: SeatRow[] = [];
    const business: SeatRow[] = [];
    const economy: SeatRow[] = [];

    // Group seats by row number
    const rowMap = new Map<number, Map<string, Seat>>();
    seats.forEach((seat) => {
      const match = seat.seat_number.match(/^(\d+)([A-F])$/);
      if (!match) return;
      const rowNum = parseInt(match[1]);
      const col = match[2];

      if (!rowMap.has(rowNum)) rowMap.set(rowNum, new Map());
      rowMap.get(rowNum)!.set(col, seat);
    });

    // Build rows
    const sortedRows = Array.from(rowMap.keys()).sort((a, b) => a - b);
    for (const rowNum of sortedRows) {
      const cols = rowMap.get(rowNum)!;

      // Determine which class zone and column layout
      if (rowNum <= 2) {
        // First Class: A, B, _, C, D (4 seats with aisle)
        const row: SeatRow = {
          row: rowNum,
          seats: [
            cols.get('A') || null,
            cols.get('B') || null,
            null, // aisle
            cols.get('C') || null,
            cols.get('D') || null,
          ],
        };
        first.push(row);
      } else if (rowNum <= 5) {
        // Business: A, B, C, _, D, E, F (6 seats with aisle)
        const row: SeatRow = {
          row: rowNum,
          seats: [
            cols.get('A') || null,
            cols.get('B') || null,
            cols.get('C') || null,
            null, // aisle
            cols.get('D') || null,
            cols.get('E') || null,
            cols.get('F') || null,
          ],
        };
        business.push(row);
      } else {
        // Economy: A, B, C, _, D, E, F
        const row: SeatRow = {
          row: rowNum,
          seats: [
            cols.get('A') || null,
            cols.get('B') || null,
            cols.get('C') || null,
            null, // aisle
            cols.get('D') || null,
            cols.get('E') || null,
            cols.get('F') || null,
          ],
        };
        economy.push(row);
      }
    }

    return { firstClass: first, businessClass: business, economyClass: economy };
  }, [seats]);

  const getSeatClass = (seat: Seat) => {
    if (userSeatId && seat.id === userSeatId) return 'seat seat-yours';
    if (selectedSeat?.id === seat.id) return 'seat seat-selected';
    if (!seat.is_available) return 'seat seat-occupied';
    return 'seat seat-available';
  };

  const renderRow = (row: SeatRow, seatSize: string) => (
    <div key={row.row} className="flex items-center gap-1.5 justify-center">
      {/* Row number */}
      <span className="w-6 text-right text-xs text-surface-500 font-mono mr-1">
        {row.row}
      </span>

      {row.seats.map((seat, colIdx) => {
        if (seat === null) {
          // Aisle gap
          return <div key={`aisle-${colIdx}`} className="w-4" />;
        }

        return (
          <div key={seat.id} className="tooltip-wrapper">
            <button
              onClick={() => onSeatSelect(seat)}
              disabled={!seat.is_available && seat.id !== userSeatId}
              className={`${getSeatClass(seat)} ${seatSize} rounded-md flex items-center justify-center text-xs font-mono transition-all`}
              aria-label={`Seat ${seat.seat_number}, ${seat.class} class, ${seat.is_available ? 'available' : 'occupied'}, extra fee ₹${seat.extra_fee}`}
            >
              {seat.seat_number.slice(-1)}
            </button>
            {/* Tooltip */}
            <div className="tooltip">
              <div className="font-semibold">{seat.seat_number}</div>
              <div className="capitalize text-surface-400">{seat.class}</div>
              {seat.extra_fee > 0 && (
                <div className="text-primary-400">+₹{seat.extra_fee}</div>
              )}
              {!seat.is_available && <div className="text-red-400">Occupied</div>}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="glass-card rounded-2xl p-6 overflow-x-auto" style={{ touchAction: 'pan-x pan-y' }}>
      {/* Aircraft Nose */}
      <div className="flex justify-center mb-6">
        <div className="w-24 h-12 bg-gradient-to-b from-surface-600/30 to-transparent rounded-t-full border border-surface-600/30 border-b-0 flex items-center justify-center">
          <span className="text-xs text-surface-500">FRONT</span>
        </div>
      </div>

      {/* Column Headers */}
      <div className="flex items-center gap-1.5 justify-center mb-3">
        <span className="w-6 mr-1" />
        {['A', 'B', 'C', '', 'D', 'E', 'F'].map((col, i) =>
          col === '' ? (
            <div key={`header-aisle-${i}`} className="w-4" />
          ) : (
            <div key={col} className="w-10 h-6 flex items-center justify-center text-xs font-semibold text-surface-400">
              {col}
            </div>
          )
        )}
      </div>

      {/* First Class */}
      {firstClass.length > 0 && (
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-3 px-7">
            <div className="h-px flex-1 bg-yellow-500/30" />
            <span className="text-xs font-semibold text-yellow-400/80 uppercase tracking-wider">First Class</span>
            <div className="h-px flex-1 bg-yellow-500/30" />
          </div>
          <div className="space-y-1.5">
            {firstClass.map((row) => renderRow(row, 'w-12 h-10'))}
          </div>
        </div>
      )}

      {/* Business Class */}
      {businessClass.length > 0 && (
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-3 mt-4 px-7">
            <div className="h-px flex-1 bg-blue-500/30" />
            <span className="text-xs font-semibold text-blue-400/80 uppercase tracking-wider">Business</span>
            <div className="h-px flex-1 bg-blue-500/30" />
          </div>
          <div className="space-y-1.5">
            {businessClass.map((row) => renderRow(row, 'w-10 h-9'))}
          </div>
        </div>
      )}

      {/* Economy Class */}
      {economyClass.length > 0 && (
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-3 mt-4 px-7">
            <div className="h-px flex-1 bg-surface-500/30" />
            <span className="text-xs font-semibold text-surface-400 uppercase tracking-wider">Economy</span>
            <div className="h-px flex-1 bg-surface-500/30" />
          </div>
          <div className="space-y-1.5">
            {economyClass.map((row) => renderRow(row, 'w-10 h-8'))}
          </div>
        </div>
      )}

      {/* Aircraft Tail */}
      <div className="flex justify-center mt-6">
        <div className="w-16 h-8 bg-gradient-to-t from-surface-600/30 to-transparent rounded-b-full border border-surface-600/30 border-t-0 flex items-center justify-center">
          <span className="text-xs text-surface-500">REAR</span>
        </div>
      </div>
    </div>
  );
}
