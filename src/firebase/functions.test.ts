jest.mock('@/firebase/client', () => ({
  getFirebaseClient: jest.fn(),
}));

jest.mock('firebase/functions', () => ({
  connectFunctionsEmulator: jest.fn(),
  getFunctions: jest.fn(),
}));

describe('Firebase Functions client', () => {
  const originalHost = process.env.EXPO_PUBLIC_FIREBASE_FUNCTIONS_EMULATOR_HOST;

  afterEach(() => {
    if (originalHost === undefined) delete process.env.EXPO_PUBLIC_FIREBASE_FUNCTIONS_EMULATOR_HOST;
    else process.env.EXPO_PUBLIC_FIREBASE_FUNCTIONS_EMULATOR_HOST = originalHost;
    jest.clearAllMocks();
  });

  it('fails closed when Firebase configuration is unavailable', async () => {
    jest.isolateModules(() => {
      const client = jest.requireMock('@/firebase/client') as {
        getFirebaseClient: jest.Mock;
      };
      client.getFirebaseClient.mockReturnValue(null);
      const { getFirebaseFunctions } = jest.requireActual(
        './functions',
      ) as typeof import('./functions');
      expect(() => getFirebaseFunctions()).toThrow('mock mode');
    });
  });

  it('initializes once and connects the configured development emulator', async () => {
    jest.isolateModules(() => {
      const app = { name: 'test-app' };
      const functions = { app };
      const client = jest.requireMock('@/firebase/client') as {
        getFirebaseClient: jest.Mock;
      };
      client.getFirebaseClient.mockReturnValue(app);
      const sdk = jest.requireMock('firebase/functions') as {
        getFunctions: jest.Mock;
        connectFunctionsEmulator: jest.Mock;
      };
      sdk.getFunctions.mockReturnValue(functions);
      process.env.EXPO_PUBLIC_FIREBASE_FUNCTIONS_EMULATOR_HOST = '127.0.0.1';

      const { getFirebaseFunctions } = jest.requireActual(
        './functions',
      ) as typeof import('./functions');
      expect(getFirebaseFunctions()).toBe(functions);
      expect(getFirebaseFunctions()).toBe(functions);
      expect(sdk.getFunctions).toHaveBeenCalledTimes(1);
      expect(sdk.connectFunctionsEmulator).toHaveBeenCalledWith(functions, '127.0.0.1', 5001);
    });
  });

  it('does not connect an emulator when no host is configured', async () => {
    jest.isolateModules(() => {
      const app = { name: 'test-app' };
      const functions = { app };
      const client = jest.requireMock('@/firebase/client') as {
        getFirebaseClient: jest.Mock;
      };
      client.getFirebaseClient.mockReturnValue(app);
      const sdk = jest.requireMock('firebase/functions') as {
        getFunctions: jest.Mock;
        connectFunctionsEmulator: jest.Mock;
      };
      sdk.getFunctions.mockReturnValue(functions);
      delete process.env.EXPO_PUBLIC_FIREBASE_FUNCTIONS_EMULATOR_HOST;

      const { getFirebaseFunctions } = jest.requireActual(
        './functions',
      ) as typeof import('./functions');
      expect(getFirebaseFunctions()).toBe(functions);
      expect(sdk.connectFunctionsEmulator).not.toHaveBeenCalled();
    });
  });
});
