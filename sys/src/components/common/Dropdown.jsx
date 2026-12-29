import React from 'react';
import { ChevronDown } from 'lucide-react';

export default function Dropdown({
  label,
  id,
  options = [],
  value,
  onChange,
  className = '',
  ...props
}) {
  return (
    <div className={`field ${className}`.trim()}>
      {label && (
        <label htmlFor={id} className="field__label">
          {label}
        </label>
      )}
      <div className="field__control">
        <select id={id} value={value} onChange={onChange} className="field__select" {...props}>
          {options.map((opt) => {
            const val = typeof opt === 'string' ? opt : opt.value;
            const lbl = typeof opt === 'string' ? opt : opt.label;
            return (
              <option key={val} value={val}>
                {lbl}
              </option>
            );
          })}
        </select>
        <ChevronDown size={15} className="field__chevron" />
      </div>
    </div>
  );
}
