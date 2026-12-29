function seededRandom(seed) {
  let x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function hashString(str = 'S-001') {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) % 100000;
  }
  return hash || 1;
}

export function generateSensorReadings(
  sensor,
  { points = 24, windowSize = 5, zThreshold = 2.5, range = '24h' } = {}
) {
  const base = sensor?.baseline ?? 29;
  const sigma = sensor?.stdDev ?? 1.4;
  const seedBase = hashString(sensor?.id || 'S-001') + (range === '7d' ? 77 : range === '30d' ? 303 : 0);

  const count = range === '7d' ? 28 : range === '30d' ? 30 : points;
  const rawValues = [];

  for (let i = 0; i < count; i += 1) {
    const r = seededRandom(seedBase + i * 13.37);
    const wave = Math.sin(i * 0.55) * sigma * 0.9;
    let value = base + wave + (r - 0.5) * sigma * 1.9;

    // Inject realistic industrial anomalies
    if (i === Math.floor(count * 0.38)) value = base + sigma * (zThreshold + 1.15);
    if (i === Math.floor(count * 0.72)) value = base + sigma * (zThreshold + 0.85);
    if (i === Math.floor(count * 0.54) && count > 18) value = base - sigma * (zThreshold + 0.75);

    rawValues.push(Number(value.toFixed(2)));
  }

  return rawValues.map((value, idx) => {
    const start = Math.max(0, idx - windowSize + 1);
    const slice = rawValues.slice(start, idx + 1);
    const mean = slice.reduce((acc, v) => acc + v, 0) / slice.length;
    const variance =
      slice.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / Math.max(slice.length, 1);
    const std = Math.sqrt(variance) || sigma * 0.7;
    const upper = base + sigma * zThreshold;
    const lower = base - sigma * zThreshold;
    const zScore = Number(((value - base) / (sigma || 1)).toFixed(2));
    const isAnomaly = value > upper || value < lower;

    let label;
    if (range === '7d') {
      label = `Day ${idx + 1}`;
    } else if (range === '30d') {
      label = `D${idx + 1}`;
    } else {
      const hour = String((idx * Math.max(1, Math.floor(24 / count))) % 24).padStart(2, '0');
      label = `${hour}:00`;
    }

    return {
      index: idx,
      time: label,
      timestamp: `Dec ${24 - Math.floor((count - idx) / 12)}, ${String((idx * 2) % 24).padStart(2, '0')}:${idx % 2 === 0 ? '00' : '30'}`,
      value,
      rollingMean: Number(mean.toFixed(2)),
      rollingStd: Number(std.toFixed(2)),
      upperThreshold: Number(upper.toFixed(2)),
      lowerThreshold: Number(lower.toFixed(2)),
      zScore,
      isAnomaly,
      anomalyValue: isAnomaly ? value : null,
    };
  });
}

export const dashboardTempSeries = [
  { time: '10:00', value: 27.8, rollingMean: 28.4, upper: 35.0, lower: 22.0, zScore: -0.45, isAnomaly: false, anomalyValue: null },
  { time: '10:30', value: 30.1, rollingMean: 28.8, upper: 35.0, lower: 22.0, zScore: 0.72, isAnomaly: false, anomalyValue: null },
  { time: '11:00', value: 31.4, rollingMean: 29.4, upper: 35.0, lower: 22.0, zScore: 1.38, isAnomaly: false, anomalyValue: null },
  { time: '11:30', value: 29.2, rollingMean: 29.6, upper: 35.0, lower: 22.0, zScore: 0.25, isAnomaly: false, anomalyValue: null },
  { time: '12:00', value: 28.6, rollingMean: 29.4, upper: 35.0, lower: 22.0, zScore: -0.05, isAnomaly: false, anomalyValue: null },
  { time: '12:30', value: 30.4, rollingMean: 29.6, upper: 35.0, lower: 22.0, zScore: 0.88, isAnomaly: false, anomalyValue: null },
  { time: '13:00', value: 32.8, rollingMean: 30.2, upper: 35.0, lower: 22.0, zScore: 2.04, isAnomaly: false, anomalyValue: null },
  { time: '13:30', value: 37.9, rollingMean: 31.5, upper: 35.0, lower: 22.0, zScore: 4.58, isAnomaly: true, anomalyValue: 37.9 },
  { time: '14:00', value: 33.4, rollingMean: 32.1, upper: 35.0, lower: 22.0, zScore: 2.28, isAnomaly: false, anomalyValue: null },
  { time: '14:30', value: 30.8, rollingMean: 31.9, upper: 35.0, lower: 22.0, zScore: 1.02, isAnomaly: false, anomalyValue: null },
  { time: '15:00', value: 29.5, rollingMean: 31.4, upper: 35.0, lower: 22.0, zScore: 0.41, isAnomaly: false, anomalyValue: null },
  { time: '15:30', value: 36.2, rollingMean: 32.1, upper: 35.0, lower: 22.0, zScore: 3.64, isAnomaly: true, anomalyValue: 36.2 },
  { time: '16:00', value: 28.9, rollingMean: 31.6, upper: 35.0, lower: 22.0, zScore: 0.12, isAnomaly: false, anomalyValue: null },
];

export const reportBarData = [
  { date: 'Dec 18', normal: 1420, anomalies: 18 },
  { date: 'Dec 19', normal: 1580, anomalies: 12 },
  { date: 'Dec 20', normal: 1390, anomalies: 24 },
  { date: 'Dec 21', normal: 1640, anomalies: 9 },
  { date: 'Dec 22', normal: 1510, anomalies: 15 },
  { date: 'Dec 23', normal: 1720, anomalies: 6 },
  { date: 'Dec 24', normal: 1680, anomalies: 11 },
];

export const mockReadings = dashboardTempSeries;
