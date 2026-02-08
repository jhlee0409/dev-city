'use client';

interface LoadingScreenProps {
  message?: string;
  progress?: number;
  stage?: 'connect' | 'survey' | 'generate' | 'render';
}

const STAGE_MESSAGES: Record<string, string> = {
  connect: 'Connecting to GitHub...',
  survey: 'Surveying the land...',
  generate: 'Commissioning pixel artists...',
  render: 'Building your city...',
};

export default function LoadingScreen({ message, progress, stage }: LoadingScreenProps) {
  const displayMessage = message ?? (stage ? STAGE_MESSAGES[stage] : 'Loading...');

  return (
    <div className="h-screen w-screen flex flex-col items-center justify-center bg-gray-900 text-white">
      <div className="flex flex-col items-center gap-6 max-w-sm w-full px-8">
        {/* Pixel art building animation */}
        <div className="relative w-16 h-20 flex flex-col items-center justify-end">
          <div className="w-12 h-3 bg-blue-500 rounded-sm animate-pulse" />
          <div className="w-10 h-3 bg-blue-400 rounded-sm animate-pulse" style={{ animationDelay: '150ms' }} />
          <div className="w-8 h-3 bg-blue-300 rounded-sm animate-pulse" style={{ animationDelay: '300ms' }} />
          <div className="w-6 h-3 bg-blue-200 rounded-sm animate-pulse" style={{ animationDelay: '450ms' }} />
          <div className="w-4 h-2 bg-blue-100 rounded-sm animate-pulse" style={{ animationDelay: '600ms' }} />
        </div>

        <p className="text-sm text-gray-400 text-center animate-pulse">{displayMessage}</p>

        {progress !== undefined && (
          <div className="w-full">
            <div className="w-full h-1.5 bg-gray-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-500 rounded-full transition-all duration-500 ease-out"
                style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
              />
            </div>
            <p className="text-xs text-gray-500 mt-1 text-center">{Math.round(progress)}%</p>
          </div>
        )}
      </div>
    </div>
  );
}
