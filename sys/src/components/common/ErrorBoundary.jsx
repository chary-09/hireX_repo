import React from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('IoT Monitor UI error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="center-card-screen">
          <div className="center-card">
            <div className="center-card__icon">
              <AlertTriangle size={26} />
            </div>
            <h1 className="page-header__title">Something went wrong</h1>
            <p className="center-card__text">
              An unexpected error occurred while rendering this page.
            </p>
            <div className="center-card__err">
              {String(this.state.error?.message || this.state.error || 'Unknown error')}
            </div>
            <div className="center-card__action">
              <button
                type="button"
                className="btn btn--primary btn--md"
                onClick={() => window.location.reload()}
              >
                <RotateCw size={15} />
                Reload App
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
