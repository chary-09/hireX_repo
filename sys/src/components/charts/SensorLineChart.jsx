import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';
import { CHART_COLORS } from '../../utils/constants.js';

function CustomTooltip({ active, payload, label, unit }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip__title">{label}</div>
      <div className="chart-tooltip__row">
        <span className="text-accent">Reading:</span>
        <span className="font-semibold text-primary">
          {row.value} {unit}
        </span>
      </div>
      {row.rollingMean !== undefined && (
        <div className="chart-tooltip__row">
          <span className="text-cyan">Rolling Mean:</span>
          <span className="font-semibold text-primary">
            {row.rollingMean} {unit}
          </span>
        </div>
      )}
      {row.isAnomaly && (
        <div className="chart-tooltip__anomaly">
          Anomaly Detected (z = {row.zScore})
        </div>
      )}
    </div>
  );
}

export default function SensorLineChart({
  data = [],
  unit = '',
  height = 260,
  showRollingMean = true,
  showThresholds = false,
  upperThreshold,
  lowerThreshold,
  showLegend = true,
}) {
  return (
    <div>
      <div style={{ width: '100%', height }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="sensorGreenFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={CHART_COLORS.actual} stopOpacity={0.28} />
                <stop offset="95%" stopColor={CHART_COLORS.actual} stopOpacity={0.02} />
              </linearGradient>
            </defs>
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
            <Tooltip content={<CustomTooltip unit={unit} />} />
            {showLegend && (
              <Legend
                iconType="circle"
                wrapperStyle={{ fontSize: 11, color: '#94A3B8', paddingTop: 8 }}
              />
            )}

            {showThresholds && upperThreshold !== undefined && (
              <ReferenceLine
                y={upperThreshold}
                stroke={CHART_COLORS.upperThreshold}
                strokeDasharray="5 4"
                label={{
                  value: `Max ${upperThreshold}`,
                  fill: CHART_COLORS.upperThreshold,
                  fontSize: 10,
                  position: 'insideTopRight',
                }}
              />
            )}
            {showThresholds && lowerThreshold !== undefined && (
              <ReferenceLine
                y={lowerThreshold}
                stroke={CHART_COLORS.lowerThreshold}
                strokeDasharray="5 4"
                label={{
                  value: `Min ${lowerThreshold}`,
                  fill: CHART_COLORS.lowerThreshold,
                  fontSize: 10,
                  position: 'insideBottomRight',
                }}
              />
            )}

            <Area
              type="monotone"
              dataKey="value"
              name="Reading"
              stroke={CHART_COLORS.actual}
              strokeWidth={2}
              fill="url(#sensorGreenFill)"
              dot={(props) => {
                if (!props.payload?.isAnomaly && props.payload?.anomalyValue == null) {
                  return <g key={`dot-${props.index}`} />;
                }
                if (!Number.isFinite(props.cx) || !Number.isFinite(props.cy)) {
                  return <g key={`dot-${props.index}`} />;
                }
                return (
                  <g key={`anom-${props.index}`}>
                    <circle
                      cx={props.cx}
                      cy={props.cy}
                      r={6.5}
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
              activeDot={{ r: 4, fill: CHART_COLORS.actual, stroke: '#101B2A', strokeWidth: 2 }}
            />
            {showRollingMean && (
              <Line
                type="monotone"
                dataKey="rollingMean"
                name="Rolling Mean"
                stroke={CHART_COLORS.rollingMean}
                strokeWidth={1.75}
                dot={false}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      {showLegend && (
        <div className="chart-note">
          <span className="chart-note__dot" />
          <span>Red points indicate detected anomalies</span>
        </div>
      )}
    </div>
  );
}
