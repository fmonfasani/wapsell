/**
 * Controls automatic background jobs.
 * Defaults to enabled to preserve existing production behavior.
 * Set BACKGROUND_JOBS_ENABLED=false to disable scheduled execution.
 */
export function backgroundJobsEnabled(): boolean {
  return process.env.BACKGROUND_JOBS_ENABLED !== 'false';
}
