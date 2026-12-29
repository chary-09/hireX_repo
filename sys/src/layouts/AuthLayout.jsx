import React from 'react';
import { Outlet } from 'react-router-dom';
import ToastContainer from '../components/common/ToastContainer.jsx';

export default function AuthLayout() {
  return (
    <div>
      <Outlet />
      <ToastContainer />
    </div>
  );
}
