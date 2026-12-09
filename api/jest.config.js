module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  testRegex: '.*\\.spec\\.ts$',
  transform: { '^.+\\.(t|j)s$': 'ts-jest' },
  moduleNameMapper: { '^@nestjs/typeorm$': '<rootDir>/test/typeorm.mock.ts' },
  collectCoverageFrom: ['src/**/*.ts'],
  testEnvironment: 'node',
};
