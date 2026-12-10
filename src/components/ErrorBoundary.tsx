import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch() {
    // Intentionally silent in production (zero telemetry / zero tracking)
  }

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFBF9] dark:bg-[#0A0F0E] px-6 text-center">
        <div className="ios-glass max-w-sm w-full rounded-3xl p-8 space-y-5">
          <h1 className="font-serif text-2xl font-bold text-[#111916] dark:text-[#F2F6F4]">
            Nidhaa
          </h1>
          <p className="text-sm text-[#4B5B54] dark:text-[#9AA8A1]">
            Something interrupted the view. Reload to restore your prayer schedule.
          </p>
          <button
            type="button"
            onClick={this.handleReload}
            className="w-full min-h-[44px] px-5 py-2.5 rounded-full bg-[#0B5244] dark:bg-[#47C284] text-white dark:text-[#07110D] text-sm font-semibold transition-opacity hover:opacity-90"
          >
            Reload App
          </button>
        </div>
      </div>
    );
  }
}
