import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

// Use service role or anon key — this endpoint seeds data
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export async function GET() {
  try {
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Check if flights already exist
    const { data: existing } = await supabase.from('flights').select('id').limit(1);
    if (existing && existing.length > 0) {
      return NextResponse.json({ message: 'Database already seeded', flightCount: existing.length });
    }

    // ============================
    // INSERT FLIGHTS (8 flights, 4 routes)
    // ============================
    const now = new Date();

    const flights = [
      // Route 1: DEL → BOM
      {
        id: '11111111-1111-1111-1111-111111111101',
        flight_no: 'FM-101',
        origin: 'DEL',
        destination: 'BOM',
        departs_at: new Date(now.getTime() + 3 * 86400000).toISOString(),
        arrives_at: new Date(now.getTime() + 3 * 86400000 + 2 * 3600000).toISOString(),
        aircraft_type: 'Boeing 737',
        status: 'scheduled',
        base_price: 4500,
      },
      {
        id: '11111111-1111-1111-1111-111111111102',
        flight_no: 'FM-102',
        origin: 'DEL',
        destination: 'BOM',
        departs_at: new Date(now.getTime() + 5 * 86400000).toISOString(),
        arrives_at: new Date(now.getTime() + 5 * 86400000 + 2.25 * 3600000).toISOString(),
        aircraft_type: 'Airbus A320',
        status: 'scheduled',
        base_price: 5200,
      },
      // Route 2: BLR → DEL
      {
        id: '11111111-1111-1111-1111-111111111103',
        flight_no: 'FM-203',
        origin: 'BLR',
        destination: 'DEL',
        departs_at: new Date(now.getTime() + 2 * 86400000).toISOString(),
        arrives_at: new Date(now.getTime() + 2 * 86400000 + 2.75 * 3600000).toISOString(),
        aircraft_type: 'Boeing 737',
        status: 'scheduled',
        base_price: 5800,
      },
      {
        id: '11111111-1111-1111-1111-111111111104',
        flight_no: 'FM-204',
        origin: 'BLR',
        destination: 'DEL',
        departs_at: new Date(now.getTime() + 4 * 86400000).toISOString(),
        arrives_at: new Date(now.getTime() + 4 * 86400000 + 2.5 * 3600000).toISOString(),
        aircraft_type: 'Airbus A321',
        status: 'scheduled',
        base_price: 6100,
      },
      // Route 3: BOM → MAA
      {
        id: '11111111-1111-1111-1111-111111111105',
        flight_no: 'FM-305',
        origin: 'BOM',
        destination: 'MAA',
        departs_at: new Date(now.getTime() + 1 * 86400000).toISOString(),
        arrives_at: new Date(now.getTime() + 1 * 86400000 + 1.75 * 3600000).toISOString(),
        aircraft_type: 'Boeing 737',
        status: 'scheduled',
        base_price: 3800,
      },
      {
        id: '11111111-1111-1111-1111-111111111106',
        flight_no: 'FM-306',
        origin: 'BOM',
        destination: 'MAA',
        departs_at: new Date(now.getTime() + 6 * 86400000).toISOString(),
        arrives_at: new Date(now.getTime() + 6 * 86400000 + 2 * 3600000).toISOString(),
        aircraft_type: 'Airbus A320',
        status: 'scheduled',
        base_price: 4200,
      },
      // Route 4: HYD → GOI
      {
        id: '11111111-1111-1111-1111-111111111107',
        flight_no: 'FM-407',
        origin: 'HYD',
        destination: 'GOI',
        departs_at: new Date(now.getTime() + 3 * 86400000).toISOString(),
        arrives_at: new Date(now.getTime() + 3 * 86400000 + 1.5 * 3600000).toISOString(),
        aircraft_type: 'Boeing 737',
        status: 'scheduled',
        base_price: 3200,
      },
      {
        id: '11111111-1111-1111-1111-111111111108',
        flight_no: 'FM-408',
        origin: 'HYD',
        destination: 'GOI',
        departs_at: new Date(now.getTime() + 7 * 86400000).toISOString(),
        arrives_at: new Date(now.getTime() + 7 * 86400000 + 1.75 * 3600000).toISOString(),
        aircraft_type: 'Airbus A320',
        status: 'scheduled',
        base_price: 3600,
      },
    ];

    const { error: flightError } = await supabase.from('flights').insert(flights);
    if (flightError) {
      return NextResponse.json({ error: 'Failed to insert flights', details: flightError.message }, { status: 500 });
    }

    // ============================
    // INSERT SEATS for each flight
    // ============================
    const allSeats: Array<{
      flight_id: string;
      seat_number: string;
      class: string;
      is_available: boolean;
      extra_fee: number;
    }> = [];

    const occupiedSeats = ['1A', '3B', '7C', '8D', '12A', '15F', '18B'];

    for (const flight of flights) {
      // First Class: Rows 1-2, Cols A-D
      for (let row = 1; row <= 2; row++) {
        for (const col of ['A', 'B', 'C', 'D']) {
          const seatNum = `${row}${col}`;
          allSeats.push({
            flight_id: flight.id,
            seat_number: seatNum,
            class: 'first',
            is_available: !occupiedSeats.includes(seatNum),
            extra_fee: 2500,
          });
        }
      }

      // Business Class: Rows 3-5, Cols A-F
      for (let row = 3; row <= 5; row++) {
        for (const col of ['A', 'B', 'C', 'D', 'E', 'F']) {
          const seatNum = `${row}${col}`;
          allSeats.push({
            flight_id: flight.id,
            seat_number: seatNum,
            class: 'business',
            is_available: !occupiedSeats.includes(seatNum),
            extra_fee: ['A', 'F'].includes(col) ? 800 : 500,
          });
        }
      }

      // Economy Class: Rows 6-20, Cols A-F
      for (let row = 6; row <= 20; row++) {
        for (const col of ['A', 'B', 'C', 'D', 'E', 'F']) {
          const seatNum = `${row}${col}`;
          let extraFee = 0;
          if ([10, 15].includes(row)) extraFee = 300;
          else if (['A', 'F'].includes(col)) extraFee = 150;

          allSeats.push({
            flight_id: flight.id,
            seat_number: seatNum,
            class: 'economy',
            is_available: !occupiedSeats.includes(seatNum),
            extra_fee: extraFee,
          });
        }
      }
    }

    // Insert seats in batches of 500 (Supabase limit)
    for (let i = 0; i < allSeats.length; i += 500) {
      const batch = allSeats.slice(i, i + 500);
      const { error: seatError } = await supabase.from('seats').insert(batch);
      if (seatError) {
        return NextResponse.json({
          error: `Failed to insert seats batch ${i}`,
          details: seatError.message,
        }, { status: 500 });
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Database seeded successfully!',
      flightsInserted: flights.length,
      seatsInserted: allSeats.length,
    });
  } catch (err) {
    return NextResponse.json({ error: 'Seed failed', details: String(err) }, { status: 500 });
  }
}
