'use client';

import { Server, Cpu, HardDrive, Zap, Activity, AlertTriangle } from 'lucide-react';
import { DataCenterStatus } from '@/lib/api';
import { formatDistanceToNow } from 'date-fns';

interface DataCenterCardsProps {
  datacenters: DataCenterStatus[];
  isLoading: boolean;
  error?: Error;
}

interface DataCenterCardProps {
  datacenter: DataCenterStatus;
}

function DataCenterCard({ datacenter }: DataCenterCardProps) {
  const getStatusColor = (usage: number) => {
    if (usage > 80) return 'text-red-500 bg-red-100 dark:bg-red-900';
    if (usage > 60) return 'text-yellow-500 bg-yellow-100 dark:bg-yellow-900';
    return 'text-green-500 bg-green-100 dark:bg-green-900';
  };

  const getStatusText = (usage: number) => {
    if (usage > 80) return 'High Load';
    if (usage > 60) return 'Medium Load';
    return 'Normal';
  };

  // Enhanced real-time status detection
  const parseTimestamp = (timestamp: string) => {
    // Handle different timestamp formats more robustly
    let dateStr = timestamp;
    if (!dateStr.endsWith('Z') && !dateStr.includes('+') && !dateStr.includes('-', 10)) {
      dateStr = timestamp + 'Z'; // Assume UTC if no timezone specified
    }
    return new Date(dateStr);
  };

  const lastUpdateDate = parseTimestamp(datacenter.last_update);
  const now = new Date();
  const timeDiffMs = now.getTime() - lastUpdateDate.getTime();
  const timeDiffSeconds = Math.floor(timeDiffMs / 1000);

  // Real-time debug logging for monitoring
  console.log(`[REALTIME] DC ${datacenter.dc_id}: Last update: ${datacenter.last_update}, Parsed: ${lastUpdateDate.toISOString()}, Diff: ${timeDiffSeconds}s, Now: ${now.toISOString()}`);

  const lastUpdateTime = formatDistanceToNow(lastUpdateDate, { addSuffix: true });

  // Aggressive real-time status determination for immediate feedback
  const isOffline = timeDiffSeconds > 30; // More than 30 seconds = offline (very aggressive)
  const isVeryRecent = timeDiffSeconds < 10; // Less than 10 seconds = live
  const isRecentUpdate = timeDiffSeconds < 20; // Less than 20 seconds = recent

  const getStatusInfo = () => {
    if (isOffline) return { status: 'Offline', color: 'text-red-600 dark:text-red-400', bgColor: 'bg-red-500', badge: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' };
    if (isVeryRecent) return { status: 'Live', color: 'text-green-600 dark:text-green-400', bgColor: 'bg-green-500 animate-pulse-green', badge: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' };
    if (isRecentUpdate) return { status: 'Recent', color: 'text-yellow-600 dark:text-yellow-400', bgColor: 'bg-yellow-500', badge: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' };
    return { status: 'Stale', color: 'text-orange-600 dark:text-orange-400', bgColor: 'bg-orange-500', badge: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200' };
  };

  const statusInfo = getStatusInfo();

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 border-2 ${
      isOffline ? 'border-red-300 dark:border-red-700' :
      isVeryRecent ? 'border-green-300 dark:border-green-700' :
      'border-gray-200 dark:border-gray-700'
    } hover:border-gray-300 dark:hover:border-gray-600 overflow-hidden group h-full flex flex-col ${
      isOffline ? 'opacity-75' : ''
    }`}>
      {/* Header */}
      <div className={`p-6 border-b border-gray-200 dark:border-gray-700 flex-shrink-0 ${
        isOffline ? 'bg-gradient-to-r from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20' :
        isVeryRecent ? 'bg-gradient-to-r from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20' :
        'bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-800'
      }`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-gradient-to-br from-blue-400 to-blue-600 rounded-xl shadow-lg group-hover:scale-110 transition-transform duration-300">
              <Server className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                {datacenter.dc_name}
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                ID: {datacenter.dc_id}
              </p>
            </div>
          </div>
          
          <div className={`px-3 py-1 rounded-full text-xs font-medium ${statusInfo.badge}`}>
            <div className="flex items-center space-x-1">
              <div className={`w-2 h-2 rounded-full ${statusInfo.bgColor}`}></div>
              <span>{statusInfo.status}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Metrics */}
      <div className="p-6 flex-1 flex flex-col justify-between">
        <div className="grid grid-cols-2 gap-4 mb-6">
          {/* CPU Usage */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Cpu className="w-4 h-4 text-gray-400" />
                <span className="text-sm text-gray-600 dark:text-gray-400">CPU</span>
              </div>
              <span className="text-sm font-medium text-gray-900 dark:text-white">
                {isOffline ? 'N/A' : `${Number(datacenter.cpu_usage).toFixed(1)}%`}
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
              <div
                className={`h-3 rounded-full transition-all duration-500 ${
                  isOffline ? 'bg-gray-400' :
                  datacenter.cpu_usage > 80 ? 'bg-gradient-to-r from-red-400 to-red-600' :
                  datacenter.cpu_usage > 60 ? 'bg-gradient-to-r from-yellow-400 to-yellow-600' : 'bg-gradient-to-r from-green-400 to-green-600'
                }`}
                style={{ width: isOffline ? '0%' : `${Math.min(datacenter.cpu_usage, 100)}%` }}
              />
            </div>
          </div>

          {/* Memory Usage */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <HardDrive className="w-4 h-4 text-gray-400" />
                <span className="text-sm text-gray-600 dark:text-gray-400">Memory</span>
              </div>
              <span className="text-sm font-medium text-gray-900 dark:text-white">
                {isOffline ? 'N/A' : `${Number(datacenter.memory_usage).toFixed(1)}%`}
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
              <div
                className={`h-3 rounded-full transition-all duration-500 ${
                  isOffline ? 'bg-gray-400' :
                  datacenter.memory_usage > 80 ? 'bg-gradient-to-r from-red-400 to-red-600' :
                  datacenter.memory_usage > 60 ? 'bg-gradient-to-r from-yellow-400 to-yellow-600' : 'bg-gradient-to-r from-green-400 to-green-600'
                }`}
                style={{ width: isOffline ? '0%' : `${Math.min(datacenter.memory_usage, 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Additional Metrics */}
        <div className="grid grid-cols-3 gap-4 mb-4">
          <div className="text-center">
            <div className="flex items-center justify-center space-x-1 mb-1">
              <Activity className="w-4 h-4 text-gray-400" />
            </div>
            <div className="text-lg font-semibold text-gray-900 dark:text-white">
              {datacenter.active_tasks}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              Active Tasks
            </div>
          </div>

          <div className="text-center">
            <div className="flex items-center justify-center space-x-1 mb-1">
              <Zap className="w-4 h-4 text-gray-400" />
            </div>
            <div className="text-lg font-semibold text-gray-900 dark:text-white">
              {isOffline ? 'N/A' : `${Number(datacenter.power_consumption).toFixed(1)}W`}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              Power Usage
            </div>
          </div>

          <div className="text-center">
            <div className="flex items-center justify-center space-x-1 mb-1">
              <Server className="w-4 h-4 text-gray-400" />
            </div>
            <div className="text-lg font-semibold text-gray-900 dark:text-white">
              {datacenter.total_cores}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              CPU Cores
            </div>
          </div>
        </div>

        {/* Status and Efficiency */}
        <div className="flex items-center justify-between pt-4 border-t border-gray-200 dark:border-gray-700">
          <div className={`flex items-center space-x-2 px-2 py-1 rounded-full text-xs ${
            getStatusColor(Math.max(datacenter.cpu_usage, datacenter.memory_usage))
          }`}>
            <div className="w-2 h-2 rounded-full bg-current"></div>
            <span>{getStatusText(Math.max(datacenter.cpu_usage, datacenter.memory_usage))}</span>
          </div>
          
          {datacenter.efficiency_score && (
            <div className="text-right">
              <div className="text-sm font-medium text-gray-900 dark:text-white">
                {(datacenter.efficiency_score * 100).toFixed(0)}%
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400">
                Efficiency
              </div>
            </div>
          )}
        </div>

        {/* Last Update with Real-time Indicator */}
        <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between text-xs">
            <div className={`flex items-center space-x-2 ${statusInfo.color}`}>
              <div className={`w-2 h-2 rounded-full ${statusInfo.bgColor}`}></div>
              <span className="font-medium">{statusInfo.status}</span>
            </div>
            <span className="text-gray-500 dark:text-gray-400">
              {isOffline ? 'Offline' :
               timeDiffSeconds < 60 ? `${timeDiffSeconds}s ago` : lastUpdateTime}
            </span>
          </div>
          {isVeryRecent && !isOffline && (
            <div className="text-center mt-2">
              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${statusInfo.badge}`}>
                ● Real-time Data
              </span>
            </div>
          )}
          {isOffline && (
            <div className="text-center mt-2">
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">
                ⚠ Data Center Offline
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function LoadingCard() {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
      <div className="p-6 animate-pulse">
        <div className="flex items-center space-x-3 mb-6">
          <div className="w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
          <div>
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32 mb-2"></div>
            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-20"></div>
          </div>
        </div>
        
        <div className="space-y-4">
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded"></div>
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded"></div>
          <div className="grid grid-cols-3 gap-4">
            <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded"></div>
            <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded"></div>
            <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded"></div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DataCenterCards({ datacenters, isLoading, error }: DataCenterCardsProps) {
  if (error) {
    return (
      <div className="bg-red-50 dark:bg-red-900 border border-red-200 dark:border-red-800 rounded-lg p-6">
        <div className="flex items-center space-x-2">
          <AlertTriangle className="w-5 h-5 text-red-500" />
          <h3 className="text-lg font-medium text-red-800 dark:text-red-200">
            Error Loading Data Centers
          </h3>
        </div>
        <p className="mt-2 text-sm text-red-700 dark:text-red-300">
          Unable to fetch data center information. Please check your connection and try again.
        </p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <LoadingCard key={i} />
        ))}
      </div>
    );
  }

  if (!datacenters || datacenters.length === 0) {
    return (
      <div className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-8 text-center">
        <Server className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
          No Data Centers Found
        </h3>
        <p className="text-gray-600 dark:text-gray-400">
          No data centers are currently reporting metrics.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
          Data Center Status
        </h2>
        <div className="text-sm text-gray-500 dark:text-gray-400">
          {datacenters.length} data center{datacenters.length !== 1 ? 's' : ''} active
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 auto-rows-fr">
        {datacenters.map((datacenter) => (
          <DataCenterCard key={datacenter.dc_id} datacenter={datacenter} />
        ))}
      </div>
    </div>
  );
}
