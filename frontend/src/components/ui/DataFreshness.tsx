'use client';

import { Clock, CheckCircle, AlertCircle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface DataFreshnessProps {
  lastUpdate?: Date | string;
  className?: string;
  showIcon?: boolean;
}

export function DataFreshness({ lastUpdate, className = '', showIcon = true }: DataFreshnessProps) {
  if (!lastUpdate) {
    return (
      <div className={`flex items-center space-x-1 text-gray-500 dark:text-gray-400 ${className}`}>
        {showIcon && <AlertCircle size={12} />}
        <span className="text-xs">No data</span>
      </div>
    );
  }

  const updateTime = new Date(lastUpdate);
  const now = new Date();
  const timeDiff = now.getTime() - updateTime.getTime();
  const isRecent = timeDiff < 10000; // Less than 10 seconds
  const isStale = timeDiff > 30000; // More than 30 seconds

  const getStatusColor = () => {
    if (isRecent) return 'text-green-600 dark:text-green-400';
    if (isStale) return 'text-red-600 dark:text-red-400';
    return 'text-yellow-600 dark:text-yellow-400';
  };

  const getStatusIcon = () => {
    if (isRecent) return <CheckCircle size={12} className="animate-pulse-green" />;
    if (isStale) return <AlertCircle size={12} />;
    return <Clock size={12} />;
  };

  const getStatusText = () => {
    if (isRecent) return 'Live';
    if (isStale) return 'Stale';
    return 'Recent';
  };

  return (
    <div className={`flex items-center space-x-1 ${getStatusColor()} ${className}`}>
      {showIcon && getStatusIcon()}
      <span className="text-xs">
        {getStatusText()} • {formatDistanceToNow(updateTime, { addSuffix: true })}
      </span>
    </div>
  );
}

// Component for showing data accuracy metrics
export function DataAccuracyIndicator({ 
  accuracy, 
  confidence, 
  className = '' 
}: { 
  accuracy?: number; 
  confidence?: number; 
  className?: string; 
}) {
  const getAccuracyColor = (value: number) => {
    if (value >= 0.9) return 'text-green-600 dark:text-green-400';
    if (value >= 0.7) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-red-600 dark:text-red-400';
  };

  return (
    <div className={`flex items-center space-x-3 text-xs ${className}`}>
      {accuracy !== undefined && (
        <div className={`flex items-center space-x-1 ${getAccuracyColor(accuracy)}`}>
          <CheckCircle size={12} />
          <span>Accuracy: {(accuracy * 100).toFixed(1)}%</span>
        </div>
      )}
      {confidence !== undefined && (
        <div className={`flex items-center space-x-1 ${getAccuracyColor(confidence)}`}>
          <Clock size={12} />
          <span>Confidence: {(confidence * 100).toFixed(1)}%</span>
        </div>
      )}
    </div>
  );
}

// Real-time update indicator
export function RealTimeIndicator({ 
  isUpdating, 
  updateInterval = 3000,
  className = '' 
}: { 
  isUpdating?: boolean; 
  updateInterval?: number;
  className?: string; 
}) {
  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      <div className={`w-2 h-2 rounded-full ${
        isUpdating ? 'bg-green-500 animate-pulse-green' : 'bg-gray-400'
      }`}></div>
      <span className="text-xs text-gray-600 dark:text-gray-400">
        {isUpdating ? 'Updating...' : `Updates every ${updateInterval / 1000}s`}
      </span>
    </div>
  );
}
