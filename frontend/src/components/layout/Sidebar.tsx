'use client';

import {
  LayoutDashboard,
  Calendar,
  BarChart3,
  X,
  Server,
  Zap,
  Activity
} from 'lucide-react';
import { clsx } from 'clsx';
import { DataCenterStatus, SystemStats, EnergyReport } from '@/lib/api';

interface SidebarProps {
  isOpen: boolean;
  activeTab: string;
  onTabChange: (tab: string) => void;
  onClose: () => void;
  liveMetrics?: DataCenterStatus[];
  systemStats?: SystemStats;
  energyReport?: EnergyReport;
}

const navigation = [
  {
    id: 'overview',
    name: 'Overview',
    icon: LayoutDashboard,
    description: 'System dashboard and monitoring'
  },
  {
    id: 'schedule',
    name: 'Task Scheduling',
    icon: Calendar,
    description: 'ML-powered task assignment'
  },
  {
    id: 'analytics',
    name: 'Analytics',
    icon: BarChart3,
    description: 'Performance metrics and reports'
  }
];

// Moved quickStats inside component to use real data

export function Sidebar({ isOpen, activeTab, onTabChange, onClose, liveMetrics, energyReport }: SidebarProps) {
  // Debug sidebar props
  console.log('Sidebar render:', { isOpen, activeTab });
  // Calculate real-time quick stats
  const parseTimestamp = (timestamp: string) => {
    let dateStr = timestamp;
    if (!dateStr.endsWith('Z') && !dateStr.includes('+')) {
      dateStr = timestamp + 'Z';
    }
    return new Date(dateStr);
  };

  const now = new Date();
  const onlineDataCenters = liveMetrics?.filter(dc => {
    const lastUpdate = parseTimestamp(dc.last_update);
    const timeDiff = (now.getTime() - lastUpdate.getTime()) / 1000;
    return timeDiff <= 30; // More aggressive timing for real-time feel
  }) || [];

  const activeTasks = onlineDataCenters.reduce((sum, dc) => sum + dc.active_tasks, 0);

  // Real-time status for each data center
  const dcStatusList = liveMetrics?.map(dc => {
    const lastUpdate = parseTimestamp(dc.last_update);
    const timeDiff = (now.getTime() - lastUpdate.getTime()) / 1000;
    const isOnline = timeDiff <= 30;
    return {
      ...dc,
      isOnline,
      timeDiff: Math.floor(timeDiff)
    };
  }) || [];

  const quickStats = [
    {
      name: 'Online DCs',
      value: `${onlineDataCenters.length}/${liveMetrics?.length || 0}`,
      icon: Server,
      color: onlineDataCenters.length === liveMetrics?.length ? 'text-green-600' : 'text-yellow-600'
    },
    {
      name: 'Energy Saved',
      value: energyReport ? `${energyReport.energy_savings.toFixed(1)}%` : '0%',
      icon: Zap,
      color: 'text-green-600'
    },
    {
      name: 'Active Tasks',
      value: activeTasks.toString(),
      icon: Activity,
      color: activeTasks > 0 ? 'text-blue-600' : 'text-gray-400'
    }
  ];
  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black bg-opacity-50"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <div className={clsx(
        'fixed inset-y-0 left-0 z-50 w-80 bg-white dark:bg-gray-800 shadow-2xl border-r border-gray-200 dark:border-gray-700 transform transition-all duration-300 ease-in-out',
        isOpen ? 'translate-x-0' : '-translate-x-full'
      )}>
        <div className="flex flex-col h-full max-h-screen overflow-hidden">
          {/* Header - Fixed */}
          <div className="flex-shrink-0 flex items-center justify-between p-5 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-green-50 to-blue-50 dark:from-gray-700 dark:to-gray-800">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-green-400 to-blue-500 rounded-xl flex items-center justify-center shadow-lg">
                <Zap className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  SmartGreen
                </h2>
                <p className="text-xs text-gray-600 dark:text-gray-400">Cloud Management</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-white/50 dark:hover:bg-gray-700 transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          {/* Navigation - Scrollable */}
          <nav className="flex-1 px-5 py-4 space-y-2 overflow-y-auto custom-scrollbar min-h-0">
            {navigation.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onTabChange(item.id);
                    onClose(); // Close sidebar on mobile after selection
                  }}
                  className={clsx(
                    'w-full flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200 group',
                    isActive
                      ? 'bg-gradient-to-r from-green-100 to-blue-100 dark:from-green-900 dark:to-blue-900 text-green-700 dark:text-green-300 shadow-md border border-green-200 dark:border-green-800'
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white hover:shadow-sm'
                  )}
                >
                  <Icon
                    size={20}
                    className={clsx(
                      'mr-3 transition-all duration-200',
                      isActive
                        ? 'text-green-600 dark:text-green-400'
                        : 'text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-300'
                    )}
                  />
                  <div className="text-left">
                    <div className="font-medium">{item.name}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {item.description}
                    </div>
                  </div>
                </button>
              );
            })}
          </nav>

          {/* Quick Stats - Scrollable */}
          <div className="flex-shrink-0 border-t border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-900/50 max-h-80 overflow-hidden">
            <div className="p-5">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                <Activity className="w-4 h-4 mr-2 text-green-500" />
                Live Statistics
              </h3>
              <div className="space-y-3 max-h-32 overflow-y-auto custom-scrollbar pr-2">
              {quickStats.map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.name} className="flex items-center justify-between p-3 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 hover:shadow-md hover:border-gray-300 dark:hover:border-gray-600 transition-all duration-200">
                    <div className="flex items-center space-x-3 flex-1 min-w-0">
                      <div className={`p-2 rounded-lg ${stat.color.includes('green') ? 'bg-green-100 dark:bg-green-900' : stat.color.includes('blue') ? 'bg-blue-100 dark:bg-blue-900' : 'bg-gray-100 dark:bg-gray-700'}`}>
                        <Icon size={16} className={stat.color} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                          {stat.value}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
                          {stat.name}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

              {/* Real-time Data Center Status */}
              <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 flex items-center">
                  <Server className="w-4 h-4 mr-2" />
                  Data Centers Status
                </h4>
                <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar pr-2">
                  {dcStatusList.map((dc) => (
                    <div key={dc.dc_id} className="flex items-center justify-between text-xs p-3 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:shadow-sm transition-all duration-200">
                      <div className="flex items-center space-x-3 flex-1 min-w-0">
                        <div className={`w-3 h-3 rounded-full flex-shrink-0 ${
                          dc.isOnline ? 'bg-green-500 animate-pulse-green' : 'bg-red-500'
                        }`}></div>
                        <span className="text-gray-700 dark:text-gray-300 truncate font-medium">{dc.dc_name}</span>
                      </div>
                      <span className={`font-semibold flex-shrink-0 ml-2 text-xs ${dc.isOnline ? 'text-green-600' : 'text-red-600'}`}>
                        {dc.isOnline ? `${dc.timeDiff}s` : 'OFF'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex-shrink-0 p-5 border-t border-gray-200 dark:border-gray-700 bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-green-400 to-blue-500 rounded-xl flex items-center justify-center shadow-lg">
                <Zap className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1">
                <div className="text-sm font-semibold text-gray-900 dark:text-white">
                  SmartGreen v1.0
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  Energy-efficient cloud management
                </div>
                <div className="flex items-center space-x-1 mt-1">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse-green"></div>
                  <span className="text-xs text-green-600 dark:text-green-400 font-medium">Online</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
