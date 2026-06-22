import React from 'react';
import { render } from '@testing-library/react-native';
import { TokenDisplay } from '../../src/components/TokenDisplay';

describe('TokenDisplay', () => {
  it('renders a 6-digit token formatted with a space', () => {
    const { getByText } = render(
      <TokenDisplay token="123456" isExpiring={false} />,
    );
    expect(getByText('123 456')).toBeTruthy();
  });

  it('renders an 8-digit token formatted with a space', () => {
    const { getByText } = render(
      <TokenDisplay token="12345678" isExpiring={false} />,
    );
    expect(getByText('1234 5678')).toBeTruthy();
  });

  it('renders with correct accessibility label', () => {
    const { getByLabelText } = render(
      <TokenDisplay token="123456" isExpiring={false} />,
    );
    expect(getByLabelText(/Authentication code/)).toBeTruthy();
  });

  it('renders the placeholder token', () => {
    // "------" has 6 chars so it renders as "--- ---" (3+space+3)
    const { getByText } = render(
      <TokenDisplay token="------" isExpiring={false} />,
    );
    expect(getByText('--- ---')).toBeTruthy();
  });

  it('applies red color when isExpiring is true', () => {
    const { getByText } = render(
      <TokenDisplay token="123456" isExpiring={true} />,
    );
    const element = getByText('123 456');
    expect(element.props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ color: '#DC2626' })]),
    );
  });

  it('applies white color when isExpiring is false', () => {
    const { getByText } = render(
      <TokenDisplay token="123456" isExpiring={false} />,
    );
    const element = getByText('123 456');
    expect(element.props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ color: '#FFFFFF' })]),
    );
  });

  it('handles custom fontSize', () => {
    const { getByText } = render(
      <TokenDisplay token="123456" isExpiring={false} fontSize={24} />,
    );
    const element = getByText('123 456');
    expect(element.props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ fontSize: 24 })]),
    );
  });

  it('handles token with leading zeros', () => {
    const { getByText } = render(
      <TokenDisplay token="012345" isExpiring={false} />,
    );
    expect(getByText('012 345')).toBeTruthy();
  });
});
