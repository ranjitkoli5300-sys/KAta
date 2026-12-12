import { Prisma } from '@prisma/client';
import type { PrismaClient } from '@prisma/client';

export async function getAdminDashboard(prisma: PrismaClient) {
  const now = new Date();

  const [
    totalEvents,
    totalBookings,
    confirmedBookingsCount,
    cancelledBookingsCount,
    totalUsers,
    confirmedAgg,
    upcomingEvents,
    recentBookings,
    confirmedWithEvents,
  ] = await Promise.all([
    prisma.event.count({ where: { isDeleted: false } }),
    prisma.booking.count(),
    prisma.booking.count({ where: { status: 'CONFIRMED' } }),
    prisma.booking.count({ where: { status: 'CANCELLED' } }),
    prisma.user.count(),
    prisma.booking.aggregate({
      where: { status: 'CONFIRMED' },
      _sum: { tickets: true, totalPrice: true },
    }),
    prisma.event.findMany({
      where: { isDeleted: false, dateTime: { gte: now } },
      orderBy: { dateTime: 'asc' },
      take: 5,
    }),
    prisma.booking.findMany({
      orderBy: { bookedAt: 'desc' },
      take: 10,
      include: {
        user: { select: { id: true, name: true, email: true } },
        event: { select: { id: true, name: true, eventCode: true, dateTime: true } },
      },
    }),
    prisma.booking.findMany({
      where: { status: 'CONFIRMED' },
      include: { event: { select: { category: true } } },
    }),
  ]);

  const ticketsSold = confirmedAgg._sum?.tickets || 0;
  const revenueDecimal = new Prisma.Decimal(confirmedAgg._sum?.totalPrice || 0);

  const categoryMap = new Map<
    string,
    { category: string; revenue: Prisma.Decimal; tickets: number; bookings: number }
  >();
  for (const b of confirmedWithEvents) {
    const cat = b.event?.category || 'Other';
    const current = categoryMap.get(cat) || { category: cat, revenue: new Prisma.Decimal(0), tickets: 0, bookings: 0 };
    current.revenue = current.revenue.plus(b.totalPrice);
    current.tickets += b.tickets;
    current.bookings += 1;
    categoryMap.set(cat, current);
  }

  const revenueByCategory = Array.from(categoryMap.values()).map((entry) => ({
    category: entry.category,
    revenue: Number(entry.revenue.toFixed(2)),
    tickets: entry.tickets,
    bookings: entry.bookings,
  }));

  return {
    stats: {
      totalEvents,
      totalBookings,
      confirmedBookings: confirmedBookingsCount,
      cancelledBookings: cancelledBookingsCount,
      totalUsers,
      ticketsSold,
      revenue: revenueDecimal.toFixed(2),
    },
    upcomingEvents,
    recentBookings,
    revenueByCategory,
  };
}

export async function getAllBookingsAdmin(prisma: PrismaClient, { status }: { status?: string } = {}) {
  const where: Prisma.BookingWhereInput = {};
  if (status === 'PENDING_PAYMENT' || status === 'CONFIRMED' || status === 'CANCELLED') {
    where.status = status;
  }

  return prisma.booking.findMany({
    where,
    orderBy: { bookedAt: 'desc' },
    include: {
      user: { select: { id: true, name: true, email: true } },
      event: { select: { id: true, name: true, eventCode: true, venue: true, dateTime: true } },
    },
  });
}

export async function getAllUsersAdmin(prisma: PrismaClient) {
  return prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      email: true,
      profileImage: true,
      authProvider: true,
      role: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}
