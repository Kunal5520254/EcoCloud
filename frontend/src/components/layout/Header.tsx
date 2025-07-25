'use client';

import { Menu, Bell, Settings, Activity, Zap } from 'lucide-react';
import { SystemStats } from '@/lib/api';
import { RealTimeIndicator } from '@/components/ui/DataFreshness';
import { CompactStatusMonitor } from '@/components/ui/RealTimeStatusMonitor';

interface HeaderProps {
  onMenuClick: () => void;
  systemStats?: SystemStats;
  isOnline?: boolean;
}

export function Header({ onMenuClick, systemStats, isOnline = true }: HeaderProps) {
  return (
    <header className="bg-white/95 dark:bg-slate-800/95 backdrop-blur-xl shadow-lg border-b border-slate-200/50 dark:border-slate-700/50 sticky top-0 z-50">
      <div className="px-6 sm:px-8 lg:px-12">
        <div className="flex justify-between items-center h-20">
          {/* Left side - Enhanced Branding */}
          <div className="flex items-center space-x-6">
            <button
              onClick={onMenuClick}
              className="p-3 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all duration-200"
            >
              <Menu size={22} />
            </button>

            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-3">
                <div className="relative group">
                  <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 via-blue-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-xl group-hover:shadow-2xl transition-all duration-300">
                    <Zap className="w-6 h-6 text-white" />
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/20 via-blue-500/20 to-purple-600/20 rounded-2xl blur-xl -z-10 group-hover:blur-2xl transition-all duration-300"></div>
                </div>
                <div>
                  <h1 className="text-2xl font-black bg-gradient-to-r from-emerald-600 via-blue-600 to-purple-600 bg-clip-text text-transparent tracking-tight">
                    EcoCloud
                  </h1>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-medium tracking-wide uppercase">
                    Enterprise Platform
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Center - Enhanced System Status */}
          {systemStats && (
            <div className="hidden lg:flex items-center space-x-8">
              <div className="flex items-center space-x-3 bg-emerald-50 dark:bg-emerald-900/20 px-4 py-2 rounded-xl border border-emerald-200 dark:border-emerald-800">
                <Activity className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <div className="text-sm">
                  <span className="font-bold text-emerald-700 dark:text-emerald-300">
                    {systemStats.active_data_centers}/{systemStats.total_data_centers}
                  </span>
                  <span className="text-emerald-600 dark:text-emerald-400 ml-1">Data Centers</span>
                </div>
              </div>

              <div className="flex items-center space-x-3 bg-blue-50 dark:bg-blue-900/20 px-4 py-2 rounded-xl border border-blue-200 dark:border-blue-800">
                <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse"></div>
                <div className="text-sm">
                  <span className="font-bold text-blue-700 dark:text-blue-300">
                    {systemStats.total_tasks_processed.toLocaleString()}
                  </span>
                  <span className="text-blue-600 dark:text-blue-400 ml-1">Tasks Processed</span>
                </div>
              </div>

              {systemStats.ml_model_accuracy && (
                <div className="flex items-center space-x-3 bg-purple-50 dark:bg-purple-900/20 px-4 py-2 rounded-xl border border-purple-200 dark:border-purple-800">
                  <div className="text-sm">
                    <span className="font-bold text-purple-700 dark:text-purple-300">
                      {(systemStats.ml_model_accuracy * 100).toFixed(1)}%
                    </span>
                    <span className="text-purple-600 dark:text-purple-400 ml-1">ML Accuracy</span>
                  </div>
                </div>
              )}

              <RealTimeIndicator isUpdating={isOnline} updateInterval={2000} />
              <CompactStatusMonitor />
            </div>
          )}

          {/* Right side - Enhanced Controls */}
          <div className="flex items-center space-x-4">
            {/* System Uptime */}
            {systemStats && (
              <div className="hidden md:flex items-center space-x-2 bg-slate-50 dark:bg-slate-800 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  {Math.floor(systemStats.system_uptime)}h uptime
                </span>
              </div>
            )}

            {/* Notifications */}
            <button className="relative p-3 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all duration-200 group">
              <Bell size={22} />
              <span className="absolute top-2 right-2 block h-3 w-3 rounded-full bg-red-500 ring-2 ring-white dark:ring-slate-800 animate-pulse"></span>
              <span className="absolute -top-1 -right-1 block h-2 w-2 rounded-full bg-red-400 animate-ping"></span>
            </button>

            {/* Settings */}
            <button className="p-3 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all duration-200 group">
              <Settings size={22} className="group-hover:rotate-90 transition-transform duration-300" />
            </button>

            {/* Enhanced Status Indicator */}
            <div className="flex items-center space-x-2">
              <div className={`w-3 h-3 rounded-full ${
                isOnline ? 'bg-green-500 animate-pulse-green' : 'bg-red-500 animate-pulse'
              }`}></div>
              <span className="text-sm text-gray-600 dark:text-gray-400 hidden sm:block">
                {isOnline ? 'Online' : 'Offline'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
