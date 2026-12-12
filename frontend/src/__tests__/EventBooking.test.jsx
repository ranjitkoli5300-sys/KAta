import { describe, it, expect, jest } from '@jest/globals';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import EventDetails from '../pages/EventDetails.jsx';
import { AuthContext } from '../context/AuthContext.jsx';
import api from '../services/api.js';

describe('EventDetails & Booking Flow (TDD)', () => {
  it('displays dynamic total price when quantity changes', async () => {
    jest.spyOn(api, 'get').mockResolvedValueOnce({
      data: {
        event: {
          id: 'ev-1',
          eventCode: 'KATA-101',
          name: 'KATA Midnight Concert',
          description: 'Live electronic music night.',
          venue: 'Skyline Arena',
          category: 'Music',
          dateTime: new Date(Date.now() + 7 * 86400000).toISOString(),
          ticketPrice: '50.00',
          totalSeats: 100,
          availableSeats: 5,
          image: '',
        },
      },
    });

    render(
      <AuthContext.Provider value={{ user: { id: 'u1', name: 'Aarav', role: 'USER' }, loading: false }}>
        <MemoryRouter initialEntries={['/events/ev-1']}>
          <Routes>
            <Route path="/events/:id" element={<EventDetails />} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    );

    await waitFor(() => {
      expect(screen.getByText('KATA Midnight Concert')).toBeInTheDocument();
    });
    expect(screen.getByTestId('booking-total')).toHaveTextContent('₹50.00');

    const plusBtn = screen.getByRole('button', { name: /increase tickets/i });
    await userEvent.click(plusBtn);
    expect(screen.getByTestId('booking-total')).toHaveTextContent('₹100.00');
  });

  it('disables booking button when event is sold out', async () => {
    jest.spyOn(api, 'get').mockResolvedValueOnce({
      data: {
        event: {
          id: 'ev-2',
          eventCode: 'KATA-102',
          name: 'Sold Out Showcase',
          description: 'Full house.',
          venue: 'Main Hall',
          category: 'Arts',
          dateTime: new Date(Date.now() + 7 * 86400000).toISOString(),
          ticketPrice: '75.00',
          totalSeats: 50,
          availableSeats: 0,
          image: '',
        },
      },
    });

    render(
      <AuthContext.Provider value={{ user: { id: 'u1', name: 'Aarav', role: 'USER' }, loading: false }}>
        <MemoryRouter initialEntries={['/events/ev-2']}>
          <Routes>
            <Route path="/events/:id" element={<EventDetails />} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    );

    const btn = await screen.findByRole('button', { name: /sold out/i });
    expect(btn).toBeDisabled();
  });
});
