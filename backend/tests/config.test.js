const load = (env) => {
  jest.resetModules();
  const old = { ...process.env };
  Object.assign(process.env, env);
  const mod = require('../src/config/env');
  process.env = old;
  return mod;
};

describe('validateProductionConfig', () => {
  const base = { NODE_ENV: 'production', JWT_SECRET: 'x'.repeat(32), DB_PASSWORD: 'secret' };

  it('accepts a complete production config', () => {
    expect(load(base).validateProductionConfig).not.toThrow();
  });

  it('rejects a short JWT secret', () => {
    expect(load({ ...base, JWT_SECRET: 'short' }).validateProductionConfig).toThrow('JWT_SECRET');
  });

  it('rejects an empty database password', () => {
    expect(load({ ...base, DB_PASSWORD: '' }).validateProductionConfig).toThrow('DB_PASSWORD');
  });
});
