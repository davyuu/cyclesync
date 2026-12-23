import { colors } from './tokens';

function luminance(hex: string): number {
  const channels = [1, 3, 5].map(
    (offset) => Number.parseInt(hex.slice(offset, offset + 2), 16) / 255,
  );
  const linear = channels.map((channel) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0]! + 0.7152 * linear[1]! + 0.0722 * linear[2]!;
}

function contrastRatio(foreground: string, background: string): number {
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0]! + 0.05) / (values[1]! + 0.05);
}

describe('theme text contrast', () => {
  it.each([
    ['primary text on canvas', colors.ink, colors.canvas],
    ['primary text on surface', colors.ink, colors.surface],
    ['secondary text on canvas', colors.secondaryInk, colors.canvas],
    ['secondary text on blush', colors.secondaryInk, colors.blush],
    ['muted text on canvas', colors.muted, colors.canvas],
    ['muted text on surface', colors.muted, colors.surface],
    ['muted text on blush', colors.muted, colors.blush],
    ['period marker text on rose', colors.plum, colors.rose],
    ['white text on primary button', '#FFFFFF', colors.plum],
    ['error text on error notice', '#8F3047', colors.blush],
  ])('%s meets WCAG AA for normal text', (_label, foreground, background) => {
    expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(4.5);
  });
});
