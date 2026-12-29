import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import Header from './Header.jsx';
import MobileNav from './MobileNav.jsx';
import ToastContainer from '../common/ToastContainer.jsx';

export default function MainLayout() {
  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-column">
        <Header />
        <main className="page-content">
          <Outlet />
        </main>
        <MobileNav />
      </div>
      <ToastContainer />
    </div>
  );
}
