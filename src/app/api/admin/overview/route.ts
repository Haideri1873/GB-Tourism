import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { escapeCsvCell } from "@/lib/security";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request, "overview:read");
  if (!auth.ok) return auth.response;

  const db = await getDb();
  const format = request.nextUrl.searchParams.get("format");

  const [
    visitorsRow,
    bookingsAgg,
    paidRevRow,
    customersRow,
    activeToursRow,
    unreadInquiriesRow,
    monthlyStats,
    dailyBookings,
    mostViewedTours,
    popularDestinations,
    recentBookings,
    recentActivities,
    customerGrowth,
  ] = await Promise.all([
    db.queryOne<{ c: number }>(
      `SELECT COUNT(*)::int AS c FROM public.page_views`
    ),
    db.queryOne<{
      total: number;
      pending: number;
      confirmed: number;
      cancelled: number;
      completed: number;
      expected: number;
    }>(
      `SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE booking_status = 'Pending')::int AS pending,
        COUNT(*) FILTER (WHERE booking_status = 'Confirmed')::int AS confirmed,
        COUNT(*) FILTER (WHERE booking_status = 'Cancelled')::int AS cancelled,
        COUNT(*) FILTER (WHERE booking_status = 'Completed')::int AS completed,
        COALESCE(SUM(CASE WHEN booking_status != 'Cancelled' THEN total_price ELSE 0 END), 0)::int AS expected
       FROM public.bookings`
    ),
    db.queryOne<{ total: number }>(
      `SELECT COALESCE(SUM(amount), 0)::int AS total FROM public.payments WHERE payment_status = 'Paid'`
    ),
    db.queryOne<{ c: number }>(
      `SELECT COUNT(*)::int AS c FROM public.customers`
    ),
    db.queryOne<{ c: number }>(
      `SELECT COUNT(*)::int AS c FROM public.tours WHERE is_published = TRUE`
    ),
    db.queryOne<{ c: number }>(
      `SELECT COUNT(*)::int AS c FROM public.inquiries WHERE is_read = FALSE`
    ),
    db.query<{
      month: string;
      bookings: number;
      bookedAmount: number;
      paidRevenue: number;
    }>(
      `
      SELECT
        to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM') AS month,
        COUNT(*)::int AS bookings,
        COALESCE(SUM(CASE WHEN booking_status != 'Cancelled' THEN total_price ELSE 0 END), 0)::int AS "bookedAmount",
        COALESCE(SUM(CASE WHEN payment_status = 'Paid' THEN total_price ELSE 0 END), 0)::int AS "paidRevenue"
      FROM public.bookings
      GROUP BY to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM')
      ORDER BY month ASC
      LIMIT 12
    `
    ),
    db.query<{ day: string; count: number; amount: number }>(
      `
      SELECT
        to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day,
        COUNT(*)::int AS count,
        COALESCE(SUM(total_price), 0)::int AS amount
      FROM public.bookings
      GROUP BY to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD')
      ORDER BY day DESC
      LIMIT 14
    `
    ),
    db.query<Record<string, unknown>>(
      `
      SELECT id, slug, title, destination, price, available_seats, view_count, rating
      FROM public.tours
      ORDER BY view_count DESC, rating DESC
      LIMIT 6
    `
    ),
    db.query<Record<string, unknown>>(
      `
      SELECT d.id, d.slug, d.name, d.region, d.rating,
        (SELECT COUNT(*)::int FROM public.bookings b WHERE b.item_title ILIKE '%' || d.name || '%') AS booking_hits
      FROM public.destinations d
      WHERE d.is_published = TRUE
      ORDER BY booking_hits DESC, d.rating DESC
      LIMIT 6
    `
    ),
    db.query<Record<string, unknown>>(
      `
      SELECT b.id, b.reference_code, b.item_title, b.booking_type, b.travelers,
             b.total_price, b.booking_status, b.payment_status, b.travel_date, b.created_at,
             c.full_name AS customer_name, c.email AS customer_email
      FROM public.bookings b
      JOIN public.customers c ON c.id = b.customer_id
      ORDER BY b.created_at DESC
      LIMIT 8
    `
    ),
    db.query<{ kind: string; actor: string; detail: string; created_at: string }>(
      `
      SELECT 'booking' AS kind, c.full_name AS actor, 'Booked ' || b.item_title AS detail, b.created_at
      FROM public.bookings b JOIN public.customers c ON c.id = b.customer_id
      UNION ALL
      SELECT 'inquiry' AS kind, full_name AS actor, 'Inquiry: ' || subject AS detail, created_at
      FROM public.inquiries
      UNION ALL
      SELECT 'review' AS kind, customer_name AS actor, 'Submitted ' || rating::text || '★ review' AS detail, created_at
      FROM public.reviews
      ORDER BY created_at DESC
      LIMIT 10
    `
    ),
    db.query<{ month: string; count: number }>(
      `SELECT to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM') AS month, COUNT(*)::int AS count
       FROM public.customers
       GROUP BY to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM')
       ORDER BY month ASC`
    ),
  ]);

  const totalVisitors = visitorsRow?.c ?? 0;
  const totalBookings = bookingsAgg?.total ?? 0;
  const pendingBookings = bookingsAgg?.pending ?? 0;
  const confirmedBookings = bookingsAgg?.confirmed ?? 0;
  const cancelledBookings = bookingsAgg?.cancelled ?? 0;
  const completedBookings = bookingsAgg?.completed ?? 0;
  const expectedRevenue = bookingsAgg?.expected ?? 0;
  const totalRevenue = paidRevRow?.total ?? 0;
  const totalCustomers = customersRow?.c ?? 0;
  const activeTours = activeToursRow?.c ?? 0;
  const unreadInquiries = unreadInquiriesRow?.c ?? 0;

  const conversionRate =
    totalVisitors > 0
      ? Number(((totalBookings / totalVisitors) * 100).toFixed(2))
      : 0;

  if (format === "csv") {
    const rows = [
      ["Metric", "Value"],
      ["Total Website Visitors", String(totalVisitors)],
      ["Total Bookings", String(totalBookings)],
      ["Pending Bookings", String(pendingBookings)],
      ["Confirmed Bookings", String(confirmedBookings)],
      ["Cancelled Bookings", String(cancelledBookings)],
      ["Completed Bookings", String(completedBookings)],
      ["Total Paid Revenue (PKR)", String(totalRevenue)],
      ["Total Booked Value (PKR)", String(expectedRevenue)],
      ["Total Customers", String(totalCustomers)],
      ["Active Tour Packages", String(activeTours)],
      ["Booking Conversion Rate (%)", String(conversionRate)],
    ];
    const csv = rows.map((r) => r.map(escapeCsvCell).join(",")).join("\n");
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="exploregb-analytics-report.csv"`,
      },
    });
  }

  return NextResponse.json({
    kpis: {
      totalVisitors,
      totalBookings,
      totalRevenue,
      expectedRevenue,
      totalCustomers,
      activeTours,
      pendingBookings,
      confirmedBookings,
      cancelledBookings,
      completedBookings,
      unreadInquiries,
      conversionRate,
    },
    monthlyStats,
    dailyBookings: dailyBookings.reverse(),
    customerGrowth,
    mostViewedTours,
    popularDestinations,
    recentBookings,
    recentActivities,
  });
}
