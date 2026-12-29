import React from 'react';
import { Search, X } from 'lucide-react';

export default function SearchBar({
  value = '',
  onChange,
  onClear,
  placeholder = 'Search...',
  className = '',
}) {
  return (
    <div className={`search-bar ${className}`.trim()}>
      <Search size={15} className="search-bar__icon" />
      <input
        type="text"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        aria-label={placeholder}
        className="search-bar__input"
      />
      {value && (
        <button
          type="button"
          onClick={() => (onClear ? onClear() : onChange?.({ target: { value: '' } }))}
          aria-label="Clear search"
          className="search-bar__clear"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}
