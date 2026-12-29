import React from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';

export default function SensorStatusChart({ data = [], centerValue, centerLabel = 'Online', height = 200 }) {
  const total = data.reduce((sum, item) => sum + item.value, 0) || 1;
  const primaryItem = data[0];
  const displayPct = centerValue ?? `${Math.round(((primaryItem?.value || 0) / total) * 100)}%`;

  return (
    <div className="donut-wrap">
      <div className="donut-box" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius="64%"
              outerRadius="86%"
              paddingAngle={3}
              stroke="none"
            >
              {data.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: '#111E2D',
                borderColor: '#26364A',
                borderRadius: 8,
                fontSize: 12,
                color: '#F8FAFC',
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-center">
          <span className="donut-center__value">{displayPct}</span>
          <span className="donut-center__label">{centerLabel}</span>
        </div>
      </div>

      <div className="donut-legend">
        {data.map((entry) => (
          <div key={entry.name} className="donut-legend__item">
            <span className="donut-legend__dot" style={{ backgroundColor: entry.color }} />
            <span>
              {entry.name} ({entry.value})
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
