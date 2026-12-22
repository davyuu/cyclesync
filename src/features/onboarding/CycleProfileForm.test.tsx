import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { CycleProfileForm } from './CycleProfileForm';

const initialValues = {
  displayName: 'Taylor',
  cycleLengthPreference: 28,
  periodLengthPreference: 5,
  lastPeriodStartDate: null,
};

describe('CycleProfileForm', () => {
  it('submits valid profile preferences', async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    const { getByText } = await render(
      <CycleProfileForm
        initialValues={initialValues}
        onSubmit={onSubmit}
        submitLabel="Save profile"
      />,
    );

    await fireEvent.press(getByText('Save profile'));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        ...initialValues,
        lastPeriodStartDate: null,
      }),
    );
  });

  it('shows validation messages and does not submit invalid preferences', async () => {
    const onSubmit = jest.fn();
    const { getByLabelText, getByText } = await render(
      <CycleProfileForm
        initialValues={initialValues}
        onSubmit={onSubmit}
        submitLabel="Save profile"
      />,
    );

    await fireEvent.changeText(getByLabelText('Display name'), ' ');
    await fireEvent.changeText(getByLabelText('Typical cycle length in days'), '10');
    await fireEvent.press(getByText('Save profile'));

    await waitFor(() => expect(getByText('Enter a name to continue.')).toBeTruthy());
    expect(getByText('Choose a cycle length from 15 to 60 days.')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('displays save errors returned by the profile service', async () => {
    const onSubmit = jest.fn().mockRejectedValue(new Error('Unable to save right now.'));
    const { getByText } = await render(
      <CycleProfileForm
        initialValues={initialValues}
        onSubmit={onSubmit}
        submitLabel="Save profile"
      />,
    );

    await fireEvent.press(getByText('Save profile'));
    await waitFor(() => expect(getByText('Unable to save right now.')).toBeTruthy());
  });
});
