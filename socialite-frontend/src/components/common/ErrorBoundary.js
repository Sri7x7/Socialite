// Error Boundary Component - Catches errors and prevents app crashes
import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null
    };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
    this.setState({ error, errorInfo });
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null
    });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAFAF8] dark:bg-[#141414] flex items-center justify-center p-4">
          <div className="max-w-md w-full card-base shadow-xl p-8 text-center">
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 bg-coral-100 dark:bg-coral-950/60 rounded-full flex items-center justify-center">
                <AlertCircle className="w-8 h-8 text-coral-600 dark:text-coral-400" />
              </div>
            </div>

            <h1 className="text-3xl font-serif italic text-[#1A1A1A] dark:text-[#F0EDEA] mb-2">
              Something went wrong
            </h1>

            <p className="text-xs text-[#5C5752] dark:text-[#A8A29E] mb-6 leading-relaxed">
              We encountered an unexpected error while rendering this view. Reloading usually resolves it.
            </p>

            {process.env.NODE_ENV === 'development' && this.state.error && (
              <details className="mb-6 text-left card-raised p-4">
                <summary className="cursor-pointer text-xs font-semibold text-[#1A1A1A] dark:text-[#F0EDEA] mb-2">
                  Error Details (Development Only)
                </summary>
                <pre className="text-[11px] text-red-600 dark:text-red-400 overflow-auto">
                  {this.state.error.toString()}
                  {this.state.errorInfo?.componentStack}
                </pre>
              </details>
            )}

            <button
              onClick={this.handleReset}
              className="inline-flex items-center justify-center gap-2 bg-coral-600 hover:bg-coral-700 text-white font-semibold px-6 py-2.5 rounded-xl text-xs transition-colors min-h-[44px]"
            >
              <RefreshCw className="w-4 h-4" />
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
