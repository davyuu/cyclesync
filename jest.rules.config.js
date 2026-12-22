const baseConfig = require('./jest.config');

module.exports = {
  ...baseConfig,
  testMatch: ['**/firestore.rules.test.ts'],
  testPathIgnorePatterns: ['/node_modules/'],
  collectCoverageFrom: [],
  coverageThreshold: {},
};
