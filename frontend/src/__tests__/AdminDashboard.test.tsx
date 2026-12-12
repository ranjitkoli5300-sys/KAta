import { describe, it, expect, jest } from '@jest/globals';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AdminDashboard from '../pages/AdminDashboard.tsx';
import { AuthContext } from '../context/AuthContext.tsx';
import api from '../services/api.ts';

describe('AdminDashboard Page (TDD)', () => {
  it('renders KATA admin statistics, revenue, and recent bookings from API', async () => {
    jest.spyOn(api, 'get').mockResolvedValueOnce({
      data: {
        stats: {
          totalEvents: 4,
          totalBookings: 12,
          confirmedBookings: 10,
          cancelledBookings: 2,
          totalUsers: 25,
          ticketsSold: 38,
          revenue: '4250.50',
        },
        upcomingEvents: [
          {
            id: 'e1',
            eventCode: 'KATA-01',
            name: 'KATA Summit',
            venue: 'Main Hall',
            category: 'Technology',
            dateTime: new Date(Date.now() + 86400000).toISOString(),
            ticketPrice: '100.00',
            totalSeats: 100,
            availableSeats: 70,
          },
        ],
        recentBookings: [
          {
            id: 'b1',
            tickets: 2,
            totalPrice: '200.00',
            status: 'CONFIRMED',
            bookedAt: new Date().toISOString(),
            user: { name: 'Riya Shah', email: 'riya@kata.test' },
            event: { name: 'KATA Summit', eventCode: 'KATA-01' },
          },
        ],
        revenueByCategory: [{ category: 'Technology', revenue: 4250.5, tickets: 38 }],
      },
    });

    render(
      <AuthContext.Provider value={{ user: { id: 'a1', name: 'Admin', role: 'ADMIN' }, loading: false }}>
        <MemoryRouter>
          <AdminDashboard />
        </MemoryRouter>
      </AuthContext.Provider>
    );

    await waitFor(() => {
      expect(screen.getByText('₹4,250.50')).toBeInTheDocument();
    });
    expect(screen.getAllByText('KATA Summit').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Riya Shah')).toBeInTheDocument();
  });
});
