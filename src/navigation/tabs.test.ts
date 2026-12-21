import { TAB_ITEMS } from '../../app/(tabs)/_layout';

describe('tab destinations', () => {
  it('registers all five foundation destinations in the intended order', () => {
    expect(TAB_ITEMS.map(({ name }) => name)).toEqual([
      'index',
      'calendar',
      'tracking',
      'partner',
      'settings',
    ]);
  });

  it('provides a visible label for every destination', () => {
    expect(TAB_ITEMS.map(({ title }) => title)).toEqual([
      'Home',
      'Calendar',
      'Log',
      'Partner',
      'Settings',
    ]);
  });
});
