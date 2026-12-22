import { connectFunctionsEmulator, getFunctions } from 'firebase/functions';

jest.mock('@/firebase/client', () => ({
  getFirebaseClient: jest.fn(),
}));

jest.mock('firebase/functions', () => ({
  connectFunctionsEmulator: jest.fn(),
  getFunctions: jest.fn(),
}));

const mockFunctions = jest.mocked({ connectFunctionsEmulator, getFunctions });

describe('Firebase Functions client', () => {
  const originalHost = process.env.EXPO_PUBLIC_FIREBASE_FUNCTIONS_EMULATOR_HOST;

  afterEach(() => {
    if (originalHost === undefined) delete process.env.EXPO_PUBLIC_FIREBASE_FUNCTIONS_EMULATOR_HOST;
    else process.env.EXPO_PUBLIC_FIREBASE_FUNCTIONS_EMULATOR_HOST = originalHost;
    jest.resetModules();
    jest.clearAllMocks();
  });

  it('fails closed when Firebase configuration is unavailable', () => {
    const client = jest.requireMock('@/firebase/client') as {
      getFirebaseClient: jest.Mock;
    };
    client.getFirebaseClient.mockReturnValue(null);
    const { getFirebaseFunctions } = require('./functions') as typeof import('./functions');
    expect(() => getFirebaseFunctions()).toThrow('mock mode');
  });

  it('initializes once and connects the configured development emulator', () => {
    const app = { name: 'test-app' };
    const functions = { app };
    const client = jest.requireMock('@/firebase/client') as {
      getFirebaseClient: jest.Mock;
    };
    client.getFirebaseClient.mockReturnValue(app);
    mockFunctions.getFunctions.mockReturnValue(functions as never);
    process.env.EXPO_PUBLIC_FIREBASE_FUNCTIONS_EMULATOR_HOST = '127.0.0.1';

    const { getFirebaseFunctions } = require('./functions') as typeof import('./functions');
    expect(getFirebaseFunctions()).toBe(functions);
    expect(getFirebaseFunctions()).toBe(functions);
    expect(mockFunctions.getFunctions).toHaveBeenCalledTimes(1);
    expect(mockFunctions.connectFunctionsEmulator).toHaveBeenCalledWith(
      functions,
      '127.0.0.1',
      5001,
    );
  });

  it('does not connect an emulator when no host is configured', () => {
    const app = { name: 'test-app' };
    const functions = { app };
    const client = jest.requireMock('@/firebase/client') as {
      getFirebaseClient: jest.Mock;
    };
    client.getFirebaseClient.mockReturnValue(app);
    mockFunctions.getFunctions.mockReturnValue(functions as never);
    delete process.env.EXPO_PUBLIC_FIREBASE_FUNCTIONS_EMULATOR_HOST;

    const { getFirebaseFunctions } = require('./functions') as typeof import('./functions');
    expect(getFirebaseFunctions()).toBe(functions);
    expect(mockFunctions.connectFunctionsEmulator).not.toHaveBeenCalled();
  });
});
