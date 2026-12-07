import { backgroundJobsEnabled } from './background-jobs';

describe('backgroundJobsEnabled', () => {
  const original = process.env.BACKGROUND_JOBS_ENABLED;

  afterEach(() => {
    if (original === undefined) delete process.env.BACKGROUND_JOBS_ENABLED;
    else process.env.BACKGROUND_JOBS_ENABLED = original;
  });

  it('is enabled by default', () => {
    delete process.env.BACKGROUND_JOBS_ENABLED;
    expect(backgroundJobsEnabled()).toBe(true);
  });

  it('is disabled only by the literal false value', () => {
    process.env.BACKGROUND_JOBS_ENABLED = 'false';
    expect(backgroundJobsEnabled()).toBe(false);
  });

  it('remains enabled for other values', () => {
    process.env.BACKGROUND_JOBS_ENABLED = '0';
    expect(backgroundJobsEnabled()).toBe(true);
  });
});
