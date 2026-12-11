export default {
  testEnvironment: 'jsdom',
  transform: {
    '^.+\\.(js|jsx)$': 'babel-jest',
  },
  moduleNameMapper: {
    '\\.(css|less|scss|sass)$': '<rootDir>/src/__tests__/styleMock.js',
  },
  setupFilesAfterEnv: ['<rootDir>/src/__tests__/setupTests.js'],
  testMatch: ['**/src/__tests__/**/*.test.{js,jsx}'],
};
