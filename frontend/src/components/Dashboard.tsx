'use client';

import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Wifi,
  WifiOff,
  LogOut
} from 'lucide-react';

import { Header } from './layout/Header';
import { Sidebar } from './layout/Sidebar';
import { MetricsGrid } from './dashboard/MetricsGrid';
import { DataCenterCards } from './dashboard/DataCenterCards';
import { EnergyChart } from './dashboard/EnergyChart';
import { TaskAssignments } from './dashboard/TaskAssignments';
import { SystemStats } from './dashboard/SystemStats';
import { TaskScheduler } from './dashboard/TaskScheduler';
import { LoadingSpinner } from './ui/LoadingSpinner';
import { ConnectionStatus } from './ui/ConnectionStatus';
import { RealTimeMonitor } from './ui/RealTimeMonitor';
import { RealTimeStatusMonitor } from './ui/RealTimeStatusMonitor';
import { WorkloadMonitor } from './dashboard/WorkloadMonitor';
import { useAuth } from './auth/AuthProvider';
import { api } from '@/lib/api';

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const { user, logout, isAuthenticated } = useAuth();

  // Debug sidebar state
  console.log('Sidebar state:', sidebarOpen);

  // Check connection status
  useEffect(() => {
    const checkConnection = async () => {
      const online = await api.testConnection();
      setIsOnline(online);
    };

    checkConnection();
    const interval = setInterval(checkConnection, 10000); // Check every 10 seconds

    return () => clearInterval(interval);
  }, []);

  // Fetch live metrics with ultra-fast real-time updates
  const { data: liveMetrics, isLoading: metricsLoading, error: metricsError, dataUpdatedAt } = useQuery({
    queryKey: ['liveMetrics'],
    queryFn: api.getLiveMetrics,
    refetchInterval: isOnline ? 2000 : false, // Ultra-fast updates - every 2 seconds
    retry: 3,
    retryDelay: 500,
    staleTime: 0, // Always consider data stale for real-time updates
    gcTime: 10000, // Keep data for 10 seconds only
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refetchIntervalInBackground: true, // Continue updates in background
  });

  // Fetch system stats with real-time accuracy
  const { data: systemStats, isLoading: statsLoading } = useQuery({
    queryKey: ['systemStats'],
    queryFn: api.getSystemStats,
    refetchInterval: isOnline ? 3000 : false, // Faster updates
    retry: 2,
    staleTime: 0,
    refetchOnWindowFocus: true,
    refetchIntervalInBackground: true,
  });

  // Fetch energy report with real-time accuracy
  const { data: energyReport, isLoading: energyLoading } = useQuery({
    queryKey: ['energyReport'],
    queryFn: () => api.getEnergyReport(24), // Last 24 hours
    refetchInterval: isOnline ? 10000 : false, // More frequent updates
    retry: 2,
    staleTime: 0,
  });

  // Fetch recent task assignments with real-time accuracy
  const { data: taskAssignments, isLoading: tasksLoading } = useQuery({
    queryKey: ['taskAssignments'],
    queryFn: () => api.getTaskAssignments(50),
    refetchInterval: isOnline ? 2000 : false, // Very fast updates for real-time feel
    retry: 2,
    staleTime: 0,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });

  // Loading state for initial load
  const isInitialLoading = metricsLoading && statsLoading && energyLoading && tasksLoading;

  const renderContent = () => {
    if (isInitialLoading) {
      return (
        <div className="flex items-center justify-center min-h-[60vh]">
          <LoadingSpinner size="large" />
        </div>
      );
    }

    switch (activeTab) {
      case 'overview':
        return (
          <div className="space-y-8 animate-fade-in">
            {/* Key Metrics */}
            <section className="animate-slide-in">
              <div className="mb-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">System Metrics</h2>
                <p className="text-sm text-gray-600 dark:text-gray-400">Real-time performance indicators</p>
              </div>
              <MetricsGrid
                liveMetrics={liveMetrics}
                systemStats={systemStats}
                energyReport={energyReport}
                isLoading={metricsLoading || statsLoading || energyLoading}
              />
            </section>

            {/* Data Center Status Cards */}
            <section className="animate-slide-in" style={{ animationDelay: '0.1s' }}>
              <div className="mb-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Data Center Status</h2>
                <p className="text-sm text-gray-600 dark:text-gray-400">Live monitoring of all data centers</p>
              </div>
              <DataCenterCards
                datacenters={liveMetrics || []}
                isLoading={metricsLoading}
                error={metricsError || undefined}
              />
            </section>

            {/* Analytics and Monitoring */}
            <section className="animate-slide-in" style={{ animationDelay: '0.2s' }}>
              <div className="mb-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Analytics & Monitoring</h2>
                <p className="text-sm text-gray-600 dark:text-gray-400">Energy reports and real-time monitoring</p>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-6 auto-rows-fr">
                <div className="lg:col-span-1 xl:col-span-1">
                  <EnergyChart
                    energyReport={energyReport}
                    isLoading={energyLoading}
                  />
                </div>
                <div className="lg:col-span-1 xl:col-span-1">
                  <TaskAssignments
                    assignments={taskAssignments || []}
                    isLoading={tasksLoading}
                  />
                </div>
                <div className="lg:col-span-1 xl:col-span-1">
                  <RealTimeMonitor
                    isConnected={isOnline}
                    lastUpdate={dataUpdatedAt ? new Date(dataUpdatedAt) : undefined}
                    updateInterval={2000}
                    dataPoints={liveMetrics?.length || 0}
                  />
                </div>
                <div className="lg:col-span-1 xl:col-span-1">
                  <RealTimeStatusMonitor />
                </div>
              </div>
            </section>
          </div>
        );

      case 'schedule':
        return (
          <div className="space-y-6 animate-fade-in">
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <div className="animate-slide-in">
                <TaskScheduler />
              </div>
              <div className="animate-slide-in" style={{ animationDelay: '0.1s' }}>
                <WorkloadMonitor />
              </div>
            </div>
            <div className="animate-slide-in" style={{ animationDelay: '0.2s' }}>
              <TaskAssignments
                assignments={taskAssignments || []}
                isLoading={tasksLoading}
                showDetails={true}
              />
            </div>
          </div>
        );

      case 'analytics':
        return (
          <div className="space-y-6 animate-fade-in">
            <div className="animate-slide-in">
              <SystemStats
                stats={systemStats}
                isLoading={statsLoading}
              />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-slide-in" style={{ animationDelay: '0.1s' }}>
              <EnergyChart
                energyReport={energyReport}
                isLoading={energyLoading}
                showDetails={true}
              />
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700 hover:shadow-xl transition-shadow duration-300">
                <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white flex items-center">
                  <div className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse-green"></div>
                  ML Model Performance
                </h3>
                <div className="space-y-4">
                  <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Model Accuracy</span>
                    <span className="font-semibold text-green-600">85.2%</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Energy Savings</span>
                    <span className="font-semibold text-green-600">32.1%</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Last Retrained</span>
                    <span className="text-sm text-gray-900 dark:text-white">2 hours ago</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Predictions Made</span>
                    <span className="font-semibold text-blue-600">{taskAssignments?.length || 0}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return <div>Tab not found</div>;
    }
  };

  // Show loading if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-r from-green-400 to-blue-500 rounded-2xl flex items-center justify-center shadow-2xl mx-auto mb-4">
            <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
          </div>
          <p className="text-gray-600 dark:text-gray-400">Checking authentication...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      {/* Header */}
      <Header
        onMenuClick={() => {
          console.log('Menu clicked, current state:', sidebarOpen);
          setSidebarOpen(!sidebarOpen);
        }}
        systemStats={systemStats}
        isOnline={isOnline}
      />

      <div className="flex">
        {/* Sidebar */}
        <Sidebar
          isOpen={sidebarOpen}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          onClose={() => setSidebarOpen(false)}
          liveMetrics={liveMetrics}
          systemStats={systemStats}
          energyReport={energyReport}
        />

        {/* Main Content */}
        <main className="flex-1 min-h-screen w-full">
          <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto">
            {/* Page Title */}
            <div className="mb-6">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white flex items-center">
                    {activeTab === 'overview' && (
                      <>
                        <div className="w-3 h-3 bg-green-500 rounded-full mr-3 animate-pulse-green"></div>
                        System Overview
                      </>
                    )}
                    {activeTab === 'schedule' && (
                      <>
                        <div className="w-3 h-3 bg-blue-500 rounded-full mr-3 animate-pulse"></div>
                        Task Scheduling
                      </>
                    )}
                    {activeTab === 'analytics' && (
                      <>
                        <div className="w-3 h-3 bg-purple-500 rounded-full mr-3 animate-pulse"></div>
                        Analytics & Reports
                      </>
                    )}
                  </h1>
                  <p className="text-gray-600 dark:text-gray-400 mt-1 text-sm md:text-base">
                    {activeTab === 'overview' && 'Real-time monitoring of data center resources and energy consumption'}
                    {activeTab === 'schedule' && 'ML-powered task scheduling for optimal energy efficiency'}
                    {activeTab === 'analytics' && 'Detailed analytics and performance metrics'}
                  </p>
                </div>

                {/* User & Connection Status */}
                <div className="flex flex-col items-end space-y-2">
                  <div className="flex items-center space-x-3">
                    <ConnectionStatus isOnline={isOnline} />
                    <button
                      onClick={logout}
                      className="flex items-center space-x-1 text-gray-600 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400 transition-colors"
                    >
                      <LogOut size={16} />
                      <span className="text-sm">Logout</span>
                    </button>
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    <span className="font-medium">{user?.role}</span>
                    <span className="mx-1">•</span>
                    <span>{user?.email}</span>
                  </div>
                  {dataUpdatedAt && (
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      Data updated: {new Date(dataUpdatedAt).toLocaleTimeString()}
                    </div>
                  )}
                </div>
              </div>
            </div>



            {/* Content */}
            {renderContent()}
          </div>
        </main>
      </div>

      {/* Enhanced Status Indicators */}
      <div className="fixed bottom-4 right-4 space-y-2">
        {/* Connection Error */}
        {metricsError && (
          <div className="bg-red-500 text-white px-4 py-2 rounded-lg shadow-lg flex items-center space-x-2 animate-slide-in">
            <WifiOff size={16} />
            <span className="text-sm">Connection Error</span>
          </div>
        )}

        {/* Online Status */}
        {isOnline && !metricsError && (
          <div className="bg-green-500 text-white px-4 py-2 rounded-lg shadow-lg flex items-center space-x-2 animate-slide-in">
            <Wifi size={16} />
            <span className="text-sm">Connected</span>
          </div>
        )}
      </div>
    </div>
  );
}
