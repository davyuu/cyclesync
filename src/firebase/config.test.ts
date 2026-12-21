import { resolveRuntimeConfig } from './config';

const validFirebase = {
  apiKey: 'public-api-key',
  authDomain: 'cyclesync-dev.firebaseapp.com',
  projectId: 'cyclesync-dev',
  storageBucket: 'cyclesync-dev.appspot.com',
  messagingSenderId: '123456789',
  appId: '1:123456789:web:abcdef',
};

describe('resolveRuntimeConfig', () => {
  it('accepts complete Firebase configuration', () => {
    expect(
      resolveRuntimeConfig({
        nodeEnv: 'development',
        useMocks: 'false',
        firebase: validFirebase,
      }),
    ).toEqual({ firebase: validFirebase, useMocks: false });
  });

  it('uses mocks when explicitly requested in development, even if Firebase is configured', () => {
    expect(
      resolveRuntimeConfig({
        nodeEnv: 'development',
        useMocks: 'true',
        firebase: validFirebase,
      }),
    ).toEqual({ firebase: null, useMocks: true });
  });

  it('allows explicit mock mode for a development setup without Firebase', () => {
    expect(
      resolveRuntimeConfig({
        nodeEnv: 'development',
        useMocks: 'true',
        firebase: {},
      }),
    ).toEqual({ firebase: null, useMocks: true });
  });

  it('fails closed when Firebase configuration is missing', () => {
    expect(() =>
      resolveRuntimeConfig({
        nodeEnv: 'development',
        useMocks: 'false',
        firebase: {},
      }),
    ).toThrow('Missing Firebase configuration');
  });

  it('never permits mock mode outside development', () => {
    expect(() =>
      resolveRuntimeConfig({
        nodeEnv: 'production',
        useMocks: 'true',
        firebase: {},
      }),
    ).toThrow('Mock mode is only allowed');
  });
});
