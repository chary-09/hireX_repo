import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { CHART_COLORS } from '../../utils/constants.js';

function AnomalyTooltip({ active, payload, label, unit }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip__title">{label}</div>
      <div className="chart-tooltip__row">
        <span className="text-accent">Actual</span>
        <span className="font-semibold text-primary">
          {row.value} {unit}
        </span>
      </div>
      <div className="chart-tooltip__row">
        <span className="text-cyan">Rolling Mean</span>
        <span className="text-primary">
          {row.rollingMean} {unit}
        </span>
      </div>
      <div className="chart-tooltip__row">
        <span className="text-critical">Upper Limit</span>
        <span className="text-primary">
          {row.upperThreshold} {unit}
        </span>
      </div>
      <div className="chart-tooltip__row">
        <span style={{ color: '#60A5FA' }}>Lower Limit</span>
        <span className="text-primary">
          {row.lowerThreshold} {unit}
        </span>
      </div>
      <div className="chart-tooltip__row">
        <span className="text-secondary">Rolling Std</span>
        <span className="text-primary">{row.rollingStd}</span>
      </div>
      <div className="chart-tooltip__row">
        <span className="text-secondary">Z-Score</span>
        <span className={row.isAnomaly ? 'text-critical font-semibold' : 'text-green'}>
          {row.zScore}
        </span>
      </div>
    </div>
  );
}

export default function AnomalyChart({ data = [], unit = '', height = 310, showStdBand = false }) {
  return (
    <div>
      <div style={{ width: '100%', height }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 12, right: 16, left: -10, bottom: 4 }}>
            <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="time"
              stroke={CHART_COLORS.axisText}
              tick={{ fill: CHART_COLORS.axisText, fontSize: 11 }}
              tickLine={false}
              axisLine={{ stroke: CHART_COLORS.grid }}
            />
            <YAxis
              stroke={CHART_COLORS.axisText}
              tick={{ fill: CHART_COLORS.axisText, fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              domain={['auto', 'auto']}
            />
            <Tooltip content={<AnomalyTooltip unit={unit} />} />
            <Legend wrapperStyle={{ fontSize: 11, color: '#94A3B8', paddingTop: 10 }} />

            <Line
              type="monotone"
              dataKey="value"
              name="Reading"
              stroke={CHART_COLORS.actual}
              strokeWidth={2}
              dot={(props) => {
                if (!props.payload?.isAnomaly) return <g key={`dot-${props.index}`} />;
                if (!Number.isFinite(props.cx) || !Number.isFinite(props.cy)) {
                  return <g key={`dot-${props.index}`} />;
                }
                return (
                  <g key={`anom-${props.index}`}>
                    <circle
                      cx={props.cx}
                      cy={props.cy}
                      r={7}
                      fill={CHART_COLORS.anomaly}
                      fillOpacity={0.28}
                    />
                    <circle
                      cx={props.cx}
                      cy={props.cy}
                      r={4}
                      fill={CHART_COLORS.anomaly}
                      stroke="#F8FAFC"
                      strokeWidth={1.2}
                    />
                  </g>
                );
              }}
              activeDot={{ r: 4, fill: CHART_COLORS.actual }}
            />
            <Line
              type="monotone"
              dataKey="rollingMean"
              name="Rolling Mean"
              stroke={CHART_COLORS.rollingMean}
              strokeWidth={1.8}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="upperThreshold"
              name="Upper Threshold"
              stroke={CHART_COLORS.upperThreshold}
              strokeWidth={1.5}
              strokeDasharray="6 4"
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="lowerThreshold"
              name="Lower Threshold"
              stroke={CHART_COLORS.lowerThreshold}
              strokeWidth={1.5}
              strokeDasharray="6 4"
              dot={false}
            />
            {showStdBand && (
              <Line
                type="monotone"
                dataKey="rollingStd"
                name="Rolling Std Dev"
                stroke={CHART_COLORS.warning}
                strokeWidth={1.5}
                strokeDasharray="3 3"
                dot={false}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div className="chart-note">
        <span className="chart-note__dot" />
        <span>Anomaly markers (beyond upper / lower statistical thresholds)</span>
      </div>
    </div>
  );
}
