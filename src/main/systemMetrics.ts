import si from 'systeminformation';
import { SystemMetrics } from '../shared/types';

let lastCache: SystemMetrics = {
  cpuUsage: 0,
  cpuTemp: 0,
  gpuUsage: 0,
  gpuTemp: 0,
};

export async function readSystemMetrics(): Promise<SystemMetrics> {
  try {
    const [load, temp, graphics] = await Promise.all([
      si.currentLoad(),
      si.cpuTemperature().catch(() => ({ main: 0 })),
      si.graphics().catch(() => ({ controllers: [] })),
    ]);

    const gpu =
      graphics.controllers.find((c) => (c.utilizationGpu ?? 0) > 0 || (c.temperatureGpu ?? 0) > 0) ||
      graphics.controllers[0];

    lastCache = {
      cpuUsage: Math.round(load.currentLoad || 0),
      cpuTemp: Math.round(temp.main || 0),
      gpuUsage: Math.round(gpu?.utilizationGpu || 0),
      gpuTemp: Math.round(gpu?.temperatureGpu || 0),
    };
  } catch (err) {
    console.warn('[Metrics] Error reading system metrics:', err);
  }
  return { ...lastCache };
}
