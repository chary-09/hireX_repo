import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowLeft } from 'lucide-react';
import { ROUTES } from '../utils/constants.js';
import Button from '../components/common/Button.jsx';

export default function NotFound() {
  return (
    <div className="center-card-screen">
      <div className="center-card">
        <div className="center-card__icon">
          <AlertTriangle size={26} />
        </div>
        <h1 className="center-card__code">404</h1>
        <p className="center-card__text">
          The requested page could not be found inside IoT Monitor.
        </p>
        <div className="center-card__action">
          <Link to={ROUTES.DASHBOARD}>
            <Button>
              <ArrowLeft size={15} />
              Back to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
