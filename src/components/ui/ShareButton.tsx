'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils/helpers';

interface ShareButtonProps {
  username: string;
  className?: string;
}

export default function ShareButton({ username, className }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const url = `${window.location.origin}/city/${username}`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      onClick={handleCopy}
      className={cn(
        'px-3 py-1.5 rounded-lg text-sm border transition-colors',
        copied ? 'bg-green-600/20 border-green-500 text-green-400' : 'bg-gray-800/50 border-gray-700 text-gray-400 hover:border-gray-500',
        className
      )}
    >
      {copied ? 'Copied!' : 'Share'}
    </button>
  );
}
