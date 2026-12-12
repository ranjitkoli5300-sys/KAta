export type UserRole = 'USER' | 'ADMIN';
export type AuthProvider = 'LOCAL' | 'GOOGLE' | 'BOTH';
export type BookingStatus = 'CONFIRMED' | 'CANCELLED' | 'PENDING_PAYMENT';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  authProvider: AuthProvider;
  profileImage: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface Event {
  id: string;
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: string | number;
  totalSeats: number;
  availableSeats: number;
  image: string | null;
  isDeleted?: boolean;
}

export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: string | number;
  status: BookingStatus;
  bookedAt: string;
  event?: Event;
  user?: Pick<User, 'id' | 'name' | 'email'>;
}

export interface AdminBooking extends Omit<Booking, 'event'> {
  event?: Pick<Event, 'id' | 'name' | 'eventCode' | 'venue' | 'dateTime'>;
}

export interface AdminDashboardData {
  stats: {
    totalEvents: number;
    totalBookings: number;
    confirmedBookings: number;
    cancelledBookings: number;
    totalUsers: number;
    ticketsSold: number;
    revenue: string;
  };
  upcomingEvents: Event[];
  recentBookings: AdminBooking[];
  revenueByCategory: Array<{
    category: string;
    revenue: number;
    tickets: number;
    bookings: number;
  }>;
}

export interface EventFormValues {
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  totalSeats: number;
  image?: string | undefined;
}
