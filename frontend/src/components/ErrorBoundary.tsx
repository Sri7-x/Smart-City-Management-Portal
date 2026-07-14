import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertOctagon, RefreshCw, Home } from 'lucide-react';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error in boundary:', error, errorInfo);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleGoHome = () => {
    window.location.href = '/';
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-6 text-center transition-colors duration-300">
          <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 shadow-xl flex flex-col items-center space-y-6">
            <div className="p-4 bg-red-100 dark:bg-red-950/45 rounded-full text-red-650 dark:text-red-400">
              <AlertOctagon className="w-12 h-12" />
            </div>
            
            <div className="space-y-2">
              <h1 className="text-xl font-bold font-display text-slate-900 dark:text-white">
                Something went wrong
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                An unexpected system error occurred while rendering this interface. Please try refreshing or return to the main lobby.
              </p>
            </div>

            {this.state.error && (
              <div className="w-full p-3 rounded bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 text-left text-[10px] text-red-500 overflow-x-auto max-h-32 font-mono">
                {this.state.error.toString()}
              </div>
            )}

            <div className="flex space-x-3 w-full">
              <button
                onClick={this.handleReload}
                className="flex-1 py-2 px-4 bg-govblue-600 hover:bg-govblue-500 text-white text-xs font-bold rounded-lg shadow flex items-center justify-center space-x-1.5 transition-all"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh Page</span>
              </button>
              <button
                onClick={this.handleGoHome}
                className="flex-1 py-2 px-4 bg-slate-105 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-lg flex items-center justify-center space-x-1.5 transition-all"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Go to Home</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
