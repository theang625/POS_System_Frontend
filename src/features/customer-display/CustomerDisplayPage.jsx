import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDisplayPolling } from '../../hooks/useDisplayPolling';
import { DisplayCartView } from './DisplayCartView';
import { DisplayIdleView } from './DisplayIdleView';
import { DisplayPaidView } from './DisplayPaidView';

function formatClock(date) {
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function CustomerDisplayPage() {
  const { displayState, connectionState } = useDisplayPolling(1500);
  const [now, setNow] = useState(() => new Date());
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    function handleFullscreenChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () =>
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  async function handleToggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if fullscreen is blocked by browser policy
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Minimal Counter Header */}
      <header className="bg-surface-container-lowest/95 backdrop-blur-sm shadow-[0_8px_24px_-4px_rgba(35,26,22,0.05)]">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          {/* Brand */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-primary text-on-primary flex items-center justify-center shrink-0">
              <svg
                className="w-5 h-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
                <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
              </svg>
            </div>
            <div className="min-w-0">
              <p className="title-md text-on-surface truncate">
                Roast &amp; Till
              </p>
              <p className="label-sm text-on-surface-variant truncate">
                Customer Counter Display
              </p>
            </div>
          </div>

          {/* Right: Polling Indicator, Clock & Fullscreen */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full label-sm ${
                connectionState === 'live'
                  ? 'bg-accent-soft text-secondary'
                  : connectionState === 'reconnecting'
                    ? 'bg-error-container text-error'
                    : 'bg-surface-container-low text-on-surface-variant'
              }`}
              title="Polling GET /display every 1.5 seconds"
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  connectionState === 'live'
                    ? 'bg-accent animate-pulse'
                    : connectionState === 'reconnecting'
                      ? 'bg-error'
                      : 'bg-outline'
                }`}
              />
              {connectionState === 'live'
                ? 'Live'
                : connectionState === 'reconnecting'
                  ? 'Reconnecting...'
                  : 'Connecting...'}
            </span>

            <span className="hidden sm:inline-flex px-3 py-1 rounded-full bg-surface-container-low mono-sm text-on-surface">
              {formatClock(now)}
            </span>

            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="hidden sm:inline-flex px-3.5 py-1.5 rounded-full border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low label-sm transition-colors cursor-pointer"
            >
              {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Dynamic Counter Stage */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto p-5 sm:p-8 flex flex-col">
        {displayState.status === 'completed' ? (
          <DisplayPaidView displayState={displayState} />
        ) : displayState.status === 'ordering' ||
          displayState.status === 'paying' ? (
          <DisplayCartView displayState={displayState} />
        ) : (
          <DisplayIdleView />
        )}
      </main>
    </div>
  );
}
