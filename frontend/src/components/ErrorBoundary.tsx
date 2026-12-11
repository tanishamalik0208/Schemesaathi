import React from 'react';

interface State { hasError: boolean }

export class ErrorBoundary extends React.Component<React.PropsWithChildren, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('SchemeSaathi render error', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="error-page">
          <div className="error-state" role="alert">
            <span className="eyebrow">Something went wrong</span>
            <h1>We could not render this page.</h1>
            <p>Your saved schemes and profile remain in this browser. Reload to try again.</p>
            <button className="primary-button" onClick={() => window.location.reload()}>Reload SchemeSaathi</button>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}
