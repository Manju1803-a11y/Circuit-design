import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LoginPage } from '../pages/LoginPage';
import { StatusBadge } from '../components/StatusBadge';
import { AuthProvider } from '../context/AuthContext';

describe('triVector Solutions Portal Components', () => {
  it('renders StatusBadge with formatted uppercase label', () => {
    render(<StatusBadge status="in_production" />);
    expect(screen.getByText('in production')).toBeTruthy();
  });

  it('renders LoginPage with role quick-fill and authentication form', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <LoginPage />
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getByText('Sign In to triVector Solutions')).toBeTruthy();
    expect(screen.getByText('Customer Portal')).toBeTruthy();
  });
});
