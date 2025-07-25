'use client';

import { Wifi, WifiOff, AlertCircle } from 'lucide-react';

interface ConnectionStatusProps {
  isOnline: boolean;
  className?: string;
}

export function ConnectionStatus({ isOnline, className = '' }: ConnectionStatusProps) {
  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      {isOnline ? (
        <>
          <div className="flex items-center space-x-2 px-3 py-1 bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 rounded-full">
            <Wifi size={14} />
            <span className="text-xs font-medium">Online</span>
          </div>
        </>
      ) : (
        <>
          <div className="flex items-center space-x-2 px-3 py-1 bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 rounded-full">
            <WifiOff size={14} />
            <span className="text-xs font-medium">Offline</span>
          </div>
        </>
      )}
    </div>
  );
}

// Enhanced connection status with more details
export function DetailedConnectionStatus({ 
  isOnline, 
  lastUpdate, 
  className = '' 
}: { 
  isOnline: boolean; 
  lastUpdate?: Date; 
  className?: string; 
}) {
  const formatLastUpdate = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const seconds = Math.floor(diff / 1000);
    
    if (seconds < 60) return `${seconds}s ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h ago`;
  };

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-lg shadow p-4 ${className}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          {isOnline ? (
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse-green"></div>
              <span className="text-sm font-medium text-gray-900 dark:text-white">Connected</span>
            </div>
          ) : (
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-red-500" />
              <span className="text-sm font-medium text-red-600 dark:text-red-400">Disconnected</span>
            </div>
          )}
        </div>
        
        {lastUpdate && (
          <span className="text-xs text-gray-500 dark:text-gray-400">
            Last update: {formatLastUpdate(lastUpdate)}
          </span>
        )}
      </div>
      
      {!isOnline && (
        <div className="mt-2 text-xs text-gray-600 dark:text-gray-400">
          Attempting to reconnect...
        </div>
      )}
    </div>
  );
}
