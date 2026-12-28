import type { Installation, InstallOptions } from './index.mjs';

/** Suggest a first task for the selected skills. */
export function nextStep(report: Installation): string;

/** Format the actions and project paths from a preview or an install. */
export function summary(report: Installation): string;

/** Parse the shared flags. A wizard can handle interactive sessions. */
export function run(options?: {
  name?: string;
  version?: string;
  wizard?: (options: InstallOptions, display: { motion: boolean }) => Promise<void>;
}): Promise<void>;
