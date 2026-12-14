import { parentPort, workerData } from 'node:worker_threads';

const started = performance.now();
while (performance.now() - started < (workerData as { duration: number }).duration) {
  // CPU work runs on the worker thread so the request event loop can continue.
}
parentPort?.postMessage({ elapsedMs: Math.round(performance.now() - started) });
