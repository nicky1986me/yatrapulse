// Vitest shim to bridge import { describe, it, expect, vi } from 'vitest' to global runner
const g = globalThis as any;

export const describe = g.describe;
export const it = g.it;
export const test = g.test;
export const expect = g.expect;
export const vi = g.vi;
export const beforeAll = g.beforeAll;
export const afterAll = g.afterAll;
export const beforeEach = g.beforeEach;
export const afterEach = g.afterEach;
export const suite = g.suite;

export default {
  describe,
  it,
  test,
  expect,
  vi,
  beforeAll,
  afterAll,
  beforeEach,
  afterEach,
  suite,
};
