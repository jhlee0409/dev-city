'use client';

import { cn } from '@/lib/utils/helpers';

interface RepoCardProps {
  name: string;
  language: string;
  stars: number;
  description?: string;
  isActive?: boolean;
  onClick?: () => void;
  className?: string;
}

export default function RepoCard({ name, language, stars, description, isActive, onClick, className }: RepoCardProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full text-left p-3 rounded-lg border transition-colors',
        isActive ? 'bg-blue-900/50 border-blue-500' : 'bg-gray-800/50 border-gray-700 hover:border-gray-500',
        className
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-white truncate">{name}</span>
        <span className="text-xs text-yellow-400">{stars > 0 ? `${stars}` : ''}</span>
      </div>
      <div className="flex items-center gap-2 mt-1">
        <span className="text-xs text-gray-400">{language}</span>
      </div>
      {description && <p className="text-xs text-gray-500 mt-1 truncate">{description}</p>}
    </button>
  );
}
