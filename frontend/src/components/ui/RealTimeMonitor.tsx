'use client';

import { useState, useEffect } from 'react';
import { Activity, Clock, Database, Wifi } from 'lucide-react';

interface RealTimeMonitorProps {
  isConnected: boolean;
  lastUpdate?: Date;
  updateInterval?: number;
  dataPoints?: number;
  className?: string;
}

export function RealTimeMonitor({ 
  isConnected, 
  lastUpdate, 
  updateInterval = 3000,
  dataPoints = 0,
  className = '' 
}: RealTimeMonitorProps) {
  const [secondsSinceUpdate, setSecondsSinceUpdate] = useState(0);
  const [nextUpdateIn, setNextUpdateIn] = useState(updateInterval / 1000);

  useEffect(() => {
    const interval = setInterval(() => {
      if (lastUpdate) {
        const now = new Date();
        const diff = Math.floor((now.getTime() - lastUpdate.getTime()) / 1000);
        setSecondsSinceUpdate(diff);
      }

      // Calculate next update countdown
      if (isConnected) {
        setNextUpdateIn((prev) => {
          if (prev <= 1) {
            return updateInterval / 1000;
          }
          return prev - 1;
        });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [lastUpdate, isConnected, updateInterval]);

  const getStatusColor = () => {
    if (!isConnected) return 'text-red-500';
    if (secondsSinceUpdate < 5) return 'text-green-500';
    if (secondsSinceUpdate < 15) return 'text-yellow-500';
    return 'text-red-500';
  };

  const getStatusText = () => {
    if (!isConnected) return 'Disconnected';
    if (secondsSinceUpdate < 5) return 'Live';
    if (secondsSinceUpdate < 15) return 'Recent';
    return 'Stale';
  };

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-lg shadow p-4 border border-gray-200 dark:border-gray-700 ${className}`}>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-medium text-gray-900 dark:text-white flex items-center">
          <Activity className="w-4 h-4 mr-2" />
          Real-time Monitor
        </h3>
        <div className={`flex items-center space-x-1 ${getStatusColor()}`}>
          <div className={`w-2 h-2 rounded-full ${
            isConnected && secondsSinceUpdate < 5 ? 'animate-pulse-green bg-current' : 'bg-current'
          }`}></div>
          <span className="text-xs font-medium">{getStatusText()}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 text-xs">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-gray-600 dark:text-gray-400 flex items-center">
              <Clock className="w-3 h-3 mr-1" />
              Last Update
            </span>
            <span className={`font-medium ${getStatusColor()}`}>
              {secondsSinceUpdate}s ago
            </span>
          </div>
          
          <div className="flex items-center justify-between">
            <span className="text-gray-600 dark:text-gray-400 flex items-center">
              <Wifi className="w-3 h-3 mr-1" />
              Next Update
            </span>
            <span className="font-medium text-gray-900 dark:text-white">
              {isConnected ? `${nextUpdateIn}s` : 'N/A'}
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-gray-600 dark:text-gray-400 flex items-center">
              <Database className="w-3 h-3 mr-1" />
              Data Points
            </span>
            <span className="font-medium text-gray-900 dark:text-white">
              {dataPoints.toLocaleString()}
            </span>
          </div>
          
          <div className="flex items-center justify-between">
            <span className="text-gray-600 dark:text-gray-400">
              Frequency
            </span>
            <span className="font-medium text-gray-900 dark:text-white">
              {updateInterval / 1000}s
            </span>
          </div>
        </div>
      </div>

      {/* Update Progress Bar */}
      {isConnected && (
        <div className="mt-3">
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1">
            <div 
              className="bg-green-500 h-1 rounded-full transition-all duration-1000 ease-linear"
              style={{ 
                width: `${((updateInterval / 1000 - nextUpdateIn) / (updateInterval / 1000)) * 100}%` 
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

// Compact version for header
export function CompactRealTimeMonitor({ 
  isConnected, 
  lastUpdate, 
  className = '' 
}: Omit<RealTimeMonitorProps, 'updateInterval' | 'dataPoints'>) {
  const [secondsSinceUpdate, setSecondsSinceUpdate] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      if (lastUpdate) {
        const now = new Date();
        const diff = Math.floor((now.getTime() - lastUpdate.getTime()) / 1000);
        setSecondsSinceUpdate(diff);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [lastUpdate]);

  const getStatusColor = () => {
    if (!isConnected) return 'text-red-500';
    if (secondsSinceUpdate < 5) return 'text-green-500';
    if (secondsSinceUpdate < 15) return 'text-yellow-500';
    return 'text-red-500';
  };

  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      <div className={`w-2 h-2 rounded-full ${
        isConnected && secondsSinceUpdate < 5 ? 'animate-pulse-green bg-green-500' : 
        isConnected ? 'bg-yellow-500' : 'bg-red-500'
      }`}></div>
      <span className={`text-xs ${getStatusColor()}`}>
        {isConnected ? `${secondsSinceUpdate}s` : 'Offline'}
      </span>
    </div>
  );
}
