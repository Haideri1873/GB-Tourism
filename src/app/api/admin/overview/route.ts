import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { escapeCsvCell } from "@/lib/security";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request, "overview:read");
  if (!auth.ok) return auth.response;

  const db = getDb();
  const format = request.nextUrl.searchParams.get("format");

  const totalVisitors = (
    db.prepare(`SELECT COUNT(*) as c FROM page_views`).get() as { c: number }
  ).c;
  const totalBookings = (
    db.prepare(`SELECT COUNT(*) as c FROM bookings`).get() as { c: number }
  ).c;
  const pendingBookings = (
    db
      .prepare(`SELECT COUNT(*) as c FROM bookings WHERE booking_status = 'Pending'`)
      .get() as { c: number }
  ).c;
  const confirmedBookings = (
    db
      .prepare(`SELECT COUNT(*) as c FROM bookings WHERE booking_status = 'Confirmed'`)
      .get() as { c: number }
  ).c;
  const cancelledBookings = (
    db
      .prepare(`SELECT COUNT(*) as c FROM bookings WHERE booking_status = 'Cancelled'`)
      .get() as { c: number }
  ).c;
  const completedBookings = (
    db
      .prepare(`SELECT COUNT(*) as c FROM bookings WHERE booking_status = 'Completed'`)
      .get() as { c: number }
  ).c;

  const totalRevenue =
    (
      db
        .prepare(
          `SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE payment_status = 'Paid'`
        )
        .get() as { total: number }
    ).total || 0;

  const expectedRevenue =
    (
      db
        .prepare(
          `SELECT COALESCE(SUM(total_price), 0) as total FROM bookings WHERE booking_status != 'Cancelled'`
        )
        .get() as { total: number }
    ).total || 0;

  const totalCustomers = (
    db.prepare(`SELECT COUNT(*) as c FROM customers`).get() as { c: number }
  ).c;

  const activeTours = (
    db
      .prepare(`SELECT COUNT(*) as c FROM tours WHERE is_published = 1`)
      .get() as { c: number }
  ).c;

  const unreadInquiries = (
    db
      .prepare(`SELECT COUNT(*) as c FROM inquiries WHERE is_read = 0`)
      .get() as { c: number }
  ).c;

  // Monthly revenue & bookings (last 6 months from real bookings/payments)
  const monthlyStats = db
    .prepare(
      `
      SELECT
        substr(created_at, 1, 7) as month,
        COUNT(*) as bookings,
        COALESCE(SUM(CASE WHEN booking_status != 'Cancelled' THEN total_price ELSE 0 END), 0) as bookedAmount,
        COALESCE(SUM(CASE WHEN payment_status = 'Paid' THEN total_price ELSE 0 END), 0) as paidRevenue
      FROM bookings
      GROUP BY substr(created_at, 1, 7)
      ORDER BY month ASC
      LIMIT 12
    `
    )
    .all() as {
    month: string;
    bookings: number;
    bookedAmount: number;
    paidRevenue: number;
  }[];

  // Daily bookings (last 14 days)
  const dailyBookings = db
    .prepare(
      `
      SELECT substr(created_at, 1, 10) as day, COUNT(*) as count, COALESCE(SUM(total_price), 0) as amount
      FROM bookings
      GROUP BY substr(created_at, 1, 10)
      ORDER BY day DESC
      LIMIT 14
    `
    )
    .all() as { day: string; count: number; amount: number }[];

  // Most viewed tour packages
  const mostViewedTours = db
    .prepare(
      `
      SELECT id, slug, title, destination, price, available_seats, view_count, rating
      FROM tours
      ORDER BY view_count DESC, rating DESC
      LIMIT 6
    `
    )
    .all() as Record<string, unknown>[];

  // Popular destinations (by booking references or rating)
  const popularDestinations = db
    .prepare(
      `
      SELECT d.id, d.slug, d.name, d.region, d.rating,
        (SELECT COUNT(*) FROM bookings b WHERE b.item_title LIKE '%' || d.name || '%') as booking_hits
      FROM destinations d
      WHERE d.is_published = 1
      ORDER BY booking_hits DESC, d.rating DESC
      LIMIT 6
    `
    )
    .all() as Record<string, unknown>[];

  // Recent bookings
  const recentBookings = db
    .prepare(
      `
      SELECT b.id, b.reference_code, b.item_title, b.booking_type, b.travelers,
             b.total_price, b.booking_status, b.payment_status, b.travel_date, b.created_at,
             c.full_name as customer_name, c.email as customer_email
      FROM bookings b
      JOIN customers c ON c.id = b.customer_id
      ORDER BY b.created_at DESC
      LIMIT 8
    `
    )
    .all() as Record<string, unknown>[];

  // Recent customer activities (real inquiries, bookings, registrations, reviews)
  const recentActivities = db
    .prepare(
      `
      SELECT 'booking' as kind, c.full_name as actor, 'Booked ' || b.item_title as detail, b.created_at
      FROM bookings b JOIN customers c ON c.id = b.customer_id
      UNION ALL
      SELECT 'inquiry' as kind, full_name as actor, 'Inquiry: ' || subject as detail, created_at
      FROM inquiries
      UNION ALL
      SELECT 'review' as kind, customer_name as actor, 'Submitted ' || rating || '★ review' as detail, created_at
      FROM reviews
      ORDER BY created_at DESC
      LIMIT 10
    `
    )
    .all() as { kind: string; actor: string; detail: string; created_at: string }[];

  // Customer growth by month
  const customerGrowth = db
    .prepare(
      `SELECT substr(created_at, 1, 7) as month, COUNT(*) as count FROM customers GROUP BY substr(created_at, 1, 7) ORDER BY month ASC`
    )
    .all() as { month: string; count: number }[];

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
    const csv = rows
      .map((r) => r.map(escapeCsvCell).join(","))
      .join("\n");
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
