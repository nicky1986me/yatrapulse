import { getProviderMode } from '@/lib/env';
import type { TravelProviderAdapter } from './travel-provider.port';
import { SandboxRailProvider } from './sandbox/SandboxRailProvider';
import { getSharedSandboxStore } from './sandbox/sandbox-store';
import { IrctcPspAdapter } from './irctc-psp/IrctcPspAdapter';

export function getTravelProvider(): TravelProviderAdapter {
  if (getProviderMode() === 'authorized_partner') {
    return new IrctcPspAdapter();
  }
  return new SandboxRailProvider(getSharedSandboxStore());
}
