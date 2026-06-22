import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { PINEntry } from '../../src/components/PINEntry';

describe('PINEntry', () => {
  const mockOnPINComplete = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the title', () => {
    const { getByText } = render(
      <PINEntry onPINComplete={mockOnPINComplete} title="Enter your PIN" />,
    );
    expect(getByText('Enter your PIN')).toBeTruthy();
  });

  it('renders all numpad keys 0-9', () => {
    const { getByText } = render(
      <PINEntry onPINComplete={mockOnPINComplete} />,
    );
    for (let i = 0; i <= 9; i++) {
      expect(getByText(String(i))).toBeTruthy();
    }
  });

  it('renders the backspace key', () => {
    const { getByText } = render(
      <PINEntry onPINComplete={mockOnPINComplete} />,
    );
    expect(getByText('⌫')).toBeTruthy();
  });

  it('calls onPINComplete after 6 digits are entered', () => {
    const { getByText } = render(
      <PINEntry onPINComplete={mockOnPINComplete} />,
    );

    fireEvent.press(getByText('1'));
    fireEvent.press(getByText('2'));
    fireEvent.press(getByText('3'));
    fireEvent.press(getByText('4'));
    fireEvent.press(getByText('5'));
    fireEvent.press(getByText('6'));

    expect(mockOnPINComplete).toHaveBeenCalledWith('123456');
  });

  it('resets PIN after completion', () => {
    const { getByText } = render(
      <PINEntry onPINComplete={mockOnPINComplete} />,
    );

    // Enter first PIN
    '123456'.split('').forEach((d) => fireEvent.press(getByText(d)));
    expect(mockOnPINComplete).toHaveBeenCalledTimes(1);

    // Enter second PIN — should work from scratch
    '654321'.split('').forEach((d) => fireEvent.press(getByText(d)));
    expect(mockOnPINComplete).toHaveBeenCalledTimes(2);
    expect(mockOnPINComplete).toHaveBeenLastCalledWith('654321');
  });

  it('renders subtitle when provided', () => {
    const { getByText } = render(
      <PINEntry onPINComplete={mockOnPINComplete} subtitle="6-digit PIN required" />,
    );
    expect(getByText('6-digit PIN required')).toBeTruthy();
  });

  it('renders error message', () => {
    const { getByText } = render(
      <PINEntry
        onPINComplete={mockOnPINComplete}
        error="Incorrect PIN. 4 attempts remaining."
      />,
    );
    expect(getByText('Incorrect PIN. 4 attempts remaining.')).toBeTruthy();
  });

  it('renders Cancel button when onCancel is provided', () => {
    const mockCancel = jest.fn();
    const { getByText } = render(
      <PINEntry onPINComplete={mockOnPINComplete} onCancel={mockCancel} />,
    );
    expect(getByText('Cancel')).toBeTruthy();
  });

  it('calls onCancel when Cancel is pressed', () => {
    const mockCancel = jest.fn();
    const { getByText } = render(
      <PINEntry onPINComplete={mockOnPINComplete} onCancel={mockCancel} />,
    );
    fireEvent.press(getByText('Cancel'));
    expect(mockCancel).toHaveBeenCalled();
  });

  it('handles backspace key', () => {
    const { getByText } = render(
      <PINEntry onPINComplete={mockOnPINComplete} />,
    );

    fireEvent.press(getByText('1'));
    fireEvent.press(getByText('2'));
    fireEvent.press(getByText('⌫'));

    // After backspace, only 1 dot should be filled — enter remaining digits
    fireEvent.press(getByText('2'));
    fireEvent.press(getByText('3'));
    fireEvent.press(getByText('4'));
    fireEvent.press(getByText('5'));
    fireEvent.press(getByText('6'));

    expect(mockOnPINComplete).toHaveBeenCalledWith('123456');
  });

  it('does not respond when isLoading is true', () => {
    const { getByText } = render(
      <PINEntry onPINComplete={mockOnPINComplete} isLoading={true} />,
    );

    // Even pressing all digits should not call onPINComplete
    '123456'.split('').forEach((d) => {
      try {
        fireEvent.press(getByText(d));
      } catch {
        // Some keys may be disabled
      }
    });
    expect(mockOnPINComplete).not.toHaveBeenCalled();
  });
});
