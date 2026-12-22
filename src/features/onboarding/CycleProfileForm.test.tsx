import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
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

  it('validates period duration and optional date fields', async () => {
    const onSubmit = jest.fn();
    const { getByLabelText, getByText } = await render(
      <CycleProfileForm
        initialValues={initialValues}
        onSubmit={onSubmit}
        submitLabel="Save profile"
      />,
    );

    await fireEvent.changeText(getByLabelText('Typical cycle length in days'), '10');
    await fireEvent.changeText(getByLabelText('Typical period duration in days'), '12');
    await fireEvent.changeText(getByLabelText('Last period start date'), '2026-02-30');
    await fireEvent.press(getByText('Save profile'));

    await waitFor(() =>
      expect(getByText('Period length cannot exceed cycle length.')).toBeTruthy(),
    );
    expect(getByText('Enter a valid date in YYYY-MM-DD format.')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows a busy state while saving', async () => {
    let resolveSubmit: () => void = () => undefined;
    const onSubmit = jest.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveSubmit = resolve;
        }),
    );
    const { getByText, queryByText } = await render(
      <CycleProfileForm
        initialValues={initialValues}
        onSubmit={onSubmit}
        submitLabel="Save profile"
      />,
    );

    const pressPromise = fireEvent.press(getByText('Save profile'));
    await waitFor(() => expect(queryByText('Save profile')).toBeNull());
    await act(async () => resolveSubmit());
    await pressPromise;
    await waitFor(() => expect(getByText('Save profile')).toBeTruthy());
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

  it('shows a generic message when saving fails without an Error object', async () => {
    const onSubmit = jest.fn().mockRejectedValue('unknown failure');
    const { getByText } = await render(
      <CycleProfileForm
        initialValues={initialValues}
        onSubmit={onSubmit}
        submitLabel="Save profile"
      />,
    );

    await fireEvent.press(getByText('Save profile'));
    await waitFor(() => expect(getByText('Unable to save your profile.')).toBeTruthy());
  });
});
