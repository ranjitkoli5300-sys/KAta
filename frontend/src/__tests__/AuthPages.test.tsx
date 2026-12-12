import { describe, it, expect, jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LandingPage } from '../App.tsx';
import Login from '../pages/Login.tsx';
import Register from '../pages/Register.tsx';
import { AuthContext } from '../context/AuthContext.tsx';

jest.setTimeout(15000);

const renderWithAuth = (ui, authOverrides = {}) => {
  const value = {
    user: null,
    loading: false,
    loginAccount: jest.fn(),
    registerAccount: jest.fn(),
    loginWithGoogle: jest.fn(),
    logout: jest.fn(),
    refreshUser: jest.fn(),
    ...authOverrides,
  };
  return {
    ...render(
      <AuthContext.Provider value={value}>
        <MemoryRouter>{ui}</MemoryRouter>
      </AuthContext.Provider>
    ),
    authValue: value,
  };
};

describe('KATA Authentication Pages (TDD)', () => {
  it('shows the login page for signed-out visitors at the home URL', () => {
    renderWithAuth(
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<Login />} />
      </Routes>
    );

    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
  });

  it('renders KATA branded Login page with Welcome back heading, password toggle, and Continue with Google button', async () => {
    renderWithAuth(<Login />);
    expect(screen.getByText('KATA')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    const pwdInput = screen.getByLabelText(/^password/i);
    expect(pwdInput).toHaveAttribute('type', 'password');

    const toggleBtn = screen.getByRole('button', { name: /show password/i });
    fireEvent.click(toggleBtn);
    expect(pwdInput).toHaveAttribute('type', 'text');

    expect(screen.getByRole('button', { name: /continue with google/i })).toBeInTheDocument();
  });

  it('validates confirm password mismatch on Register page', async () => {
    const { authValue } = renderWithAuth(<Register />);
    expect(screen.getByRole('heading', { name: /create account/i })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Aarav Mehta' } });
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'aarav@kata.test' } });
    fireEvent.change(screen.getByLabelText(/^password/i), { target: { value: 'Password123!' } });
    fireEvent.change(screen.getByLabelText(/confirm password/i), { target: { value: 'Different123!' } });
    fireEvent.click(screen.getByRole('button', { name: /create account|register/i }));

    await waitFor(() => {
      expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    });
    expect(authValue.registerAccount).not.toHaveBeenCalled();
  });

  it('registers directly with email and password', async () => {
    const registerAccount = jest.fn().mockResolvedValue({ name: 'Aarav', role: 'USER' });
    renderWithAuth(<Register />, { registerAccount });

    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Aarav Mehta' } });
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'aarav@kata.test' } });
    fireEvent.change(screen.getByLabelText(/^password/i), { target: { value: 'Password123!' } });
    fireEvent.change(screen.getByLabelText(/confirm password/i), { target: { value: 'Password123!' } });
    fireEvent.click(screen.getByRole('button', { name: /register/i }));

    await waitFor(() => {
      expect(registerAccount).toHaveBeenCalledWith({
        name: 'Aarav Mehta',
        email: 'aarav@kata.test',
        password: 'Password123!',
      });
    });
  });

  it('logs in directly with email and password', async () => {
    const loginAccount = jest.fn().mockResolvedValue({ name: 'Aarav', role: 'USER' });
    renderWithAuth(<Login />, { loginAccount });

    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'aarav@kata.test' } });
    fireEvent.change(screen.getByLabelText(/^password/i), { target: { value: 'Password123!' } });
    fireEvent.click(screen.getByRole('button', { name: /login/i }));

    await waitFor(() => {
      expect(loginAccount).toHaveBeenCalledWith({
        email: 'aarav@kata.test',
        password: 'Password123!',
      });
    });
  });
});
