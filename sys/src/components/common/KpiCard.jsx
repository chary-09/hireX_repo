import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

export default function KpiCard({
  label,
  value,
  trend,
  trendPositive = true,
  icon: Icon,
  accent = 'green',
  sublabel,
  onClick,
}) {
  return (
    <div
      onClick={onClick}
      className={`kpi-card ${onClick ? 'kpi-card--clickable' : ''}`.trim()}
    >
      <div className="kpi-card__top">
        <span className="kpi-card__label">{label}</span>
        {Icon && (
          <span className={`kpi-card__icon kpi-card__icon--${accent}`}>
            <Icon size={14} />
          </span>
        )}
      </div>

      <div className="kpi-card__body">
        <span className="kpi-card__value">{value}</span>
        {trend && (
          <span
            className={`kpi-card__trend ${
              trendPositive ? 'kpi-card__trend--up' : 'kpi-card__trend--down'
            }`}
          >
            {trendPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
            {trend}
          </span>
        )}
      </div>

      {sublabel && <p className="kpi-card__sublabel">{sublabel}</p>}
    </div>
  );
}
