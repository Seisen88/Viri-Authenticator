import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { NavigationContainer } from '@react-navigation/native';
import { AccountCard } from '../../src/components/AccountCard';
import { Account } from '../../src/types';

jest.mock('../../src/hooks/useTOTP', () => ({
  useTOTP: jest.fn(() => ({
    token: '123456',
    nextToken: '789012',
    timeRemaining: 20,
    progress: 0.67,
    isExpiring: false,
    error: null,
    refresh: jest.fn(),
  })),
}));

const mockAccount: Account = {
  id: 'test-id-1',
  issuer: 'GitHub',
  label: 'user@example.com',
  secret: 'JBSWY3DPEHPK3PXP',
  algorithm: 'SHA1',
  digits: 6,
  period: 30,
  createdAt: 1704067200000,
};

const Wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <NavigationContainer>{children}</NavigationContainer>
);

describe('AccountCard', () => {
  const mockOnDelete = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders issuer name', () => {
    const { getByText } = render(
      <AccountCard account={mockAccount} onDelete={mockOnDelete} />,
      { wrapper: Wrapper },
    );
    expect(getByText('GitHub')).toBeTruthy();
  });

  it('renders account label', () => {
    const { getByText } = render(
      <AccountCard account={mockAccount} onDelete={mockOnDelete} />,
      { wrapper: Wrapper },
    );
    expect(getByText('user@example.com')).toBeTruthy();
  });

  it('renders formatted token', () => {
    const { getByText } = render(
      <AccountCard account={mockAccount} onDelete={mockOnDelete} />,
      { wrapper: Wrapper },
    );
    expect(getByText('123 456')).toBeTruthy();
  });

  it('renders next token', () => {
    const { getByText } = render(
      <AccountCard account={mockAccount} onDelete={mockOnDelete} />,
      { wrapper: Wrapper },
    );
    expect(getByText('789 012')).toBeTruthy();
  });

  it('copies token to clipboard on press', async () => {
    const clipboardSpy = jest.spyOn(Clipboard, 'setStringAsync').mockResolvedValue(true);
    const { getByAccessibilityHint } = render(
      <AccountCard account={mockAccount} onDelete={mockOnDelete} />,
      { wrapper: Wrapper },
    );

    fireEvent.press(getByAccessibilityHint(/Long press for edit/));

    await waitFor(() => {
      expect(clipboardSpy).toHaveBeenCalledWith('123456');
    });
  });

  it('shows action sheet on long press', () => {
    const alertSpy = jest.spyOn(Alert, 'alert');
    const { getByAccessibilityHint } = render(
      <AccountCard account={mockAccount} onDelete={mockOnDelete} />,
      { wrapper: Wrapper },
    );

    fireEvent(getByAccessibilityHint(/Long press for edit/), 'longPress');

    expect(alertSpy).toHaveBeenCalledWith(
      'GitHub',
      'user@example.com',
      expect.any(Array),
    );
  });

  it('shows service icon initials', () => {
    const { getByText } = render(
      <AccountCard account={mockAccount} onDelete={mockOnDelete} />,
      { wrapper: Wrapper },
    );
    expect(getByText('GI')).toBeTruthy();
  });

  it('renders error message when useTOTP returns error', () => {
    const { useTOTP } = require('../../src/hooks/useTOTP');
    (useTOTP as jest.Mock).mockReturnValueOnce({
      token: '------',
      nextToken: '------',
      timeRemaining: 0,
      progress: 0,
      isExpiring: false,
      error: 'Invalid secret key.',
      refresh: jest.fn(),
    });

    const { getByText } = render(
      <AccountCard account={mockAccount} onDelete={mockOnDelete} />,
      { wrapper: Wrapper },
    );
    expect(getByText('Invalid secret key.')).toBeTruthy();
  });

  it('does not copy placeholder token on press', async () => {
    const { useTOTP } = require('../../src/hooks/useTOTP');
    (useTOTP as jest.Mock).mockReturnValueOnce({
      token: '------',
      nextToken: '------',
      timeRemaining: 0,
      progress: 0,
      isExpiring: false,
      error: 'Invalid secret key.',
      refresh: jest.fn(),
    });

    const clipboardSpy = jest.spyOn(Clipboard, 'setStringAsync');
    const { getByAccessibilityHint } = render(
      <AccountCard account={mockAccount} onDelete={mockOnDelete} />,
      { wrapper: Wrapper },
    );

    fireEvent.press(getByAccessibilityHint(/Long press for edit/));

    await waitFor(() => {
      expect(clipboardSpy).not.toHaveBeenCalled();
    });
  });
});
