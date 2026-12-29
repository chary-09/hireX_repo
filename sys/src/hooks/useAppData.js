import { useContext } from 'react';
import { AppDataContext } from '../context/AppDataContext.jsx';

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) {
    throw new Error('useAppData must be used within an AppDataProvider');
  }
  return ctx;
}
