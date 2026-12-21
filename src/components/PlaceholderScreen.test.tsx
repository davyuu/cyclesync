import { render } from '@testing-library/react-native';
import { PlaceholderScreen } from './PlaceholderScreen';

describe('PlaceholderScreen', () => {
  it('renders the destination title, description, and scope note', async () => {
    const { getByText } = await render(
      <PlaceholderScreen
        eyebrow="YOUR HISTORY"
        title="Calendar"
        description="Your period dates and cycle estimates will appear here."
        note="No cycle dates are collected in this milestone."
      />,
    );

    expect(getByText('Calendar')).toBeTruthy();
    expect(getByText('Your period dates and cycle estimates will appear here.')).toBeTruthy();
    expect(getByText('No cycle dates are collected in this milestone.')).toBeTruthy();
  });
});
