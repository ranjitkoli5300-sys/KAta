import { describe, it, expect, jest } from '@jest/globals';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Login from '../pages/Login.jsx';
import Register from '../pages/Register.jsx';
import { AuthContext } from '../context/AuthContext.jsx';

const renderWithAuth = (ui, authOverrides = {}) => {
  const value = {
    user: null,
    loading: false,
    login: jest.fn(),
    register: jest.fn(),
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
  it('renders KATA branded Login page with Welcome back heading, password toggle, and Continue with Google button', async () => {
    renderWithAuth(<Login />);
    expect(screen.getByText('KATA')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    const pwdInput = screen.getByLabelText(/^password/i);
    expect(pwdInput).toHaveAttribute('type', 'password');

    const toggleBtn = screen.getByRole('button', { name: /show password/i });
    await userEvent.click(toggleBtn);
    expect(pwdInput).toHaveAttribute('type', 'text');

    expect(screen.getByRole('button', { name: /continue with google/i })).toBeInTheDocument();
  });

  it('validates confirm password mismatch on Register page', async () => {
    const { authValue } = renderWithAuth(<Register />);
    expect(screen.getByRole('heading', { name: /create account/i })).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText(/full name/i), 'Aarav Mehta');
    await userEvent.type(screen.getByLabelText(/email/i), 'aarav@kata.test');
    await userEvent.type(screen.getByLabelText(/^password/i), 'Password123!');
    await userEvent.type(screen.getByLabelText(/confirm password/i), 'Different123!');
    await userEvent.click(screen.getByRole('button', { name: /create account|register/i }));

    await waitFor(() => {
      expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    });
    expect(authValue.register).not.toHaveBeenCalled();
  });
});
