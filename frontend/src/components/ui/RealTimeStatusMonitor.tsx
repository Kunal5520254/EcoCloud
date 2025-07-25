'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Server, Wifi, WifiOff, AlertTriangle, CheckCircle } from 'lucide-react';
import { api, DataCenterStatus } from '@/lib/api';

interface RealTimeStatusMonitorProps {
  className?: string;
}

export function RealTimeStatusMonitor({ className = '' }: RealTimeStatusMonitorProps) {
  const [lastCheck, setLastCheck] = useState<Date>(new Date());
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'disconnected' | 'checking'>('checking');

  // Ultra-fast polling for real-time status
  const { data: liveMetrics, isError, isFetching } = useQuery({
    queryKey: ['realTimeStatus'],
    queryFn: api.getLiveMetrics,
    refetchInterval: 1000, // Check every second for ultra-real-time
    staleTime: 0,
    gcTime: 5000,
    retry: 1,
    refetchOnWindowFocus: true,
    refetchIntervalInBackground: true,
  });

  useEffect(() => {
    if (isError) {
      setConnectionStatus('disconnected');
    } else if (liveMetrics) {
      setConnectionStatus('connected');
      setLastCheck(new Date());
    }
  }, [liveMetrics, isError]);

  // Parse timestamps and determine real-time status
  const parseTimestamp = (timestamp: string) => {
    let dateStr = timestamp;
    if (!dateStr.endsWith('Z') && !dateStr.includes('+') && !dateStr.includes('-', 10)) {
      dateStr = timestamp + 'Z';
    }
    return new Date(dateStr);
  };

  const getDataCenterStatus = () => {
    if (!liveMetrics) return { online: 0, total: 0, details: [] };

    const now = new Date();
    const details = liveMetrics.map((dc: DataCenterStatus) => {
      const lastUpdate = parseTimestamp(dc.last_update);
      const timeDiff = (now.getTime() - lastUpdate.getTime()) / 1000;
      const isOnline = timeDiff <= 30; // 30 seconds threshold
      
      return {
        id: dc.dc_id,
        name: dc.dc_name,
        isOnline,
        timeDiff,
        lastUpdate: lastUpdate.toISOString()
      };
    });

    const online = details.filter(dc => dc.isOnline).length;
    return { online, total: details.length, details };
  };

  const dcStatus = getDataCenterStatus();

  const getStatusColor = () => {
    if (connectionStatus === 'disconnected') return 'text-red-500';
    if (dcStatus.online === dcStatus.total && dcStatus.total > 0) return 'text-green-500';
    if (dcStatus.online > 0) return 'text-yellow-500';
    return 'text-red-500';
  };

  const getStatusIcon = () => {
    if (connectionStatus === 'disconnected') return <WifiOff className="w-4 h-4" />;
    if (dcStatus.online === dcStatus.total && dcStatus.total > 0) return <CheckCircle className="w-4 h-4" />;
    if (dcStatus.online > 0) return <AlertTriangle className="w-4 h-4" />;
    return <Server className="w-4 h-4" />;
  };

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 p-4 ${className}`}>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white flex items-center">
          <Wifi className="w-4 h-4 mr-2" />
          Real-Time Status Monitor
        </h3>
        <div className={`flex items-center space-x-1 ${getStatusColor()}`}>
          {getStatusIcon()}
          <span className="text-xs font-medium">
            {connectionStatus === 'disconnected' ? 'Offline' : 
             dcStatus.online === dcStatus.total ? 'All Online' : 
             `${dcStatus.online}/${dcStatus.total} Online`}
          </span>
        </div>
      </div>

      {/* Connection Status */}
      <div className="space-y-2 mb-4">
        <div className="flex items-center justify-between text-xs">
          <span className="text-gray-600 dark:text-gray-400">API Connection</span>
          <div className={`flex items-center space-x-1 ${connectionStatus === 'connected' ? 'text-green-600' : 'text-red-600'}`}>
            <div className={`w-2 h-2 rounded-full ${
              connectionStatus === 'connected' ? 'bg-green-500 animate-pulse-green' : 'bg-red-500'
            }`}></div>
            <span>{connectionStatus === 'connected' ? 'Connected' : 'Disconnected'}</span>
          </div>
        </div>
        
        <div className="flex items-center justify-between text-xs">
          <span className="text-gray-600 dark:text-gray-400">Last Check</span>
          <span className="text-gray-900 dark:text-white">
            {lastCheck.toLocaleTimeString()}
          </span>
        </div>
      </div>

      {/* Data Center Status */}
      <div className="space-y-2">
        <div className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
          Data Centers ({dcStatus.online}/{dcStatus.total} online)
        </div>
        
        {dcStatus.details.map((dc) => (
          <div key={dc.id} className="flex items-center justify-between text-xs">
            <div className="flex items-center space-x-2">
              <div className={`w-2 h-2 rounded-full ${
                dc.isOnline ? 'bg-green-500 animate-pulse-green' : 'bg-red-500'
              }`}></div>
              <span className="text-gray-700 dark:text-gray-300">{dc.name}</span>
            </div>
            <span className={`font-medium ${dc.isOnline ? 'text-green-600' : 'text-red-600'}`}>
              {dc.isOnline ? `${Math.floor(dc.timeDiff)}s` : 'Offline'}
            </span>
          </div>
        ))}
      </div>

      {/* Real-time indicator */}
      <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between text-xs">
          <span className="text-gray-600 dark:text-gray-400">Update Frequency</span>
          <div className="flex items-center space-x-1">
            <div className={`w-2 h-2 rounded-full ${isFetching ? 'bg-blue-500 animate-pulse' : 'bg-gray-400'}`}></div>
            <span className="text-gray-700 dark:text-gray-300">1s intervals</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// Compact version for header
export function CompactStatusMonitor({ className = '' }: { className?: string }) {
  const { data: liveMetrics, isError } = useQuery({
    queryKey: ['compactStatus'],
    queryFn: api.getLiveMetrics,
    refetchInterval: 2000,
    staleTime: 0,
    retry: 1,
  });

  const parseTimestamp = (timestamp: string) => {
    let dateStr = timestamp;
    if (!dateStr.endsWith('Z') && !dateStr.includes('+') && !dateStr.includes('-', 10)) {
      dateStr = timestamp + 'Z';
    }
    return new Date(dateStr);
  };

  const getOnlineCount = () => {
    if (!liveMetrics || isError) return { online: 0, total: 0 };
    
    const now = new Date();
    const online = liveMetrics.filter((dc: DataCenterStatus) => {
      const lastUpdate = parseTimestamp(dc.last_update);
      const timeDiff = (now.getTime() - lastUpdate.getTime()) / 1000;
      return timeDiff <= 30;
    }).length;
    
    return { online, total: liveMetrics.length };
  };

  const { online, total } = getOnlineCount();
  const allOnline = online === total && total > 0;

  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      <div className={`w-2 h-2 rounded-full ${
        isError ? 'bg-red-500' : 
        allOnline ? 'bg-green-500 animate-pulse-green' : 
        online > 0 ? 'bg-yellow-500' : 'bg-red-500'
      }`}></div>
      <span className={`text-xs font-medium ${
        isError ? 'text-red-600' : 
        allOnline ? 'text-green-600' : 
        online > 0 ? 'text-yellow-600' : 'text-red-600'
      }`}>
        {isError ? 'API Error' : `${online}/${total} DCs`}
      </span>
    </div>
  );
}
