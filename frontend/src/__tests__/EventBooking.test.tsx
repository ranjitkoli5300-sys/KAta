import { describe, it, expect, jest, afterEach } from '@jest/globals';
import { fireEvent, render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import EventDetails from '../pages/EventDetails.tsx';
import { AuthContext } from '../context/AuthContext.tsx';
import api from '../services/api.ts';

jest.setTimeout(15000);

describe('EventDetails & Booking Flow (TDD)', () => {
  afterEach(() => {
    cleanup();
    jest.restoreAllMocks();
  });

  it('shows the event price and updates the total when quantity changes', async () => {
    const event = {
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
    };
    const getEvent = jest.spyOn(api, 'get').mockImplementation(() => Promise.resolve({ data: { event } }));

    render(
      <AuthContext.Provider value={{ user: { id: 'u1', name: 'Aarav', role: 'USER' }, loading: false }}>
        <MemoryRouter initialEntries={['/events/ev-1']}>
          <Routes>
            <Route path="/events/:id" element={<EventDetails />} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    );

    expect(getEvent).toHaveBeenCalledWith('/events/ev-1');
    expect(await screen.findByText('KATA Midnight Concert')).toBeInTheDocument();
    expect(screen.getByTestId('booking-total')).toHaveTextContent('₹50.00');

    const plusBtn = screen.getByRole('button', { name: /increase tickets/i });
    fireEvent.click(plusBtn);
    expect(screen.getByTestId('booking-total')).toHaveTextContent('₹100.00');
    expect(screen.getByTestId('ticket-count')).toHaveTextContent('2');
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
