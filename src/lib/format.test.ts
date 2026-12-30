import { describe, expect, it } from 'vitest';
import { parseEther } from 'viem';
import { formatEth, shortenAddress } from './format';

describe('formatEth', () => {
  it('shows zero without decimals', () => {
    expect(formatEth(0n)).toBe('0');
  });

  it('trims trailing zeros from whole and fractional amounts', () => {
    expect(formatEth(parseEther('1'))).toBe('1');
    expect(formatEth(parseEther('0.1000'))).toBe('0.1');
    expect(formatEth(parseEther('12.345600'))).toBe('12.3456');
  });

  it('respects the maximum decimal count', () => {
    expect(formatEth(parseEther('1.23456789'), 4)).toBe('1.2345');
    expect(formatEth(parseEther('1.23456789'), 2)).toBe('1.23');
    expect(formatEth(parseEther('1.5'), 0)).toBe('1');
  });

  it('collapses tiny non-zero amounts instead of displaying zero', () => {
    expect(formatEth(1n)).toBe('<0.0001');
    expect(formatEth(parseEther('0.00001'))).toBe('<0.0001');
    expect(formatEth(parseEther('0.0001'))).toBe('0.0001');
    expect(formatEth(parseEther('0.00019'))).toBe('0.0001');
  });
});

describe('shortenAddress', () => {
  it('shortens long addresses in the middle', () => {
    expect(shortenAddress('0x1234567890abcdef1234567890abcdef12345678')).toBe('0x1234…5678');
  });

  it('leaves short strings untouched', () => {
    expect(shortenAddress('0x1234')).toBe('0x1234');
  });
});
