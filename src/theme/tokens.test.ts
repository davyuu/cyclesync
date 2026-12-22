import { colors, radius, spacing } from './tokens';

describe('design tokens', () => {
  it('exposes a valid palette and positive spacing values', () => {
    expect(colors.canvas).toMatch(/^#[0-9A-F]{6}$/i);
    expect(spacing.lg).toBeGreaterThan(spacing.md);
    expect(radius.card).toBeGreaterThan(0);
  });
});
