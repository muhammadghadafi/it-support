module.exports = {
  testEnvironment: 'node',
  coverageThreshold: { global: { branches: 90, functions: 90, lines: 90, statements: 90 } },
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/server.js',
    '!src/config/**',
    '!src/migrations/**',
    '!src/seeders/**'
  ],
  coverageReporters: ['text-summary', 'text', 'lcov'],
  setupFiles: ['./tests/setup.js'],
  testMatch: ['**/tests/**/*.test.js']
};
