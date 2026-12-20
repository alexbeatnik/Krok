export const LIMITS = {
  memory: 24 * 1024 * 1024,
  stack: 512 * 1024,
  // Enough for multi-file setup, test and cleanup while bounding repeated UI calls.
  steps: 45,
  tsTime: 1600,
  pwTime: 18000,
  workerTime: 6000,
  browserWorkerTime: 23000,
  locatorTime: 2200,
  assertionTime: 2000,
  eventTime: 4000,
  // Desk requests carry a title or a flag. Cap buffered input at 8 KiB, including chunked bodies.
  bodyBytes: 8192,
}
