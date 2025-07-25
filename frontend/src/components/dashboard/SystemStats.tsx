'use client';

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { SystemStats as SystemStatsType } from '@/lib/api';
import { Activity, Clock, Server, TrendingUp } from 'lucide-react';

interface SystemStatsProps {
  stats?: SystemStatsType;
  isLoading: boolean;
}

export function SystemStats({ stats, isLoading }: SystemStatsProps) {
  if (isLoading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-48 mb-6"></div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-20 bg-gray-200 dark:bg-gray-700 rounded"></div>
            ))}
          </div>
          <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded"></div>
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">System Statistics</h3>
        <div className="flex items-center justify-center h-64 text-gray-500">
          No system statistics available
        </div>
      </div>
    );
  }

  // Sample performance data for chart
  const performanceData = [
    { name: 'CPU Usage', value: 65, target: 70 },
    { name: 'Memory', value: 58, target: 80 },
    { name: 'Network', value: 42, target: 60 },
    { name: 'Storage', value: 35, target: 70 },
    { name: 'Tasks', value: 78, target: 85 },
  ];

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
      <div className="flex items-center space-x-2 mb-6">
        <Activity className="w-5 h-5 text-green-500" />
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          System Performance Overview
        </h3>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <div className="flex items-center justify-center mb-2">
            <Server className="w-6 h-6 text-blue-500" />
          </div>
          <div className="text-2xl font-bold text-gray-900 dark:text-white">
            {stats.active_data_centers}/{stats.total_data_centers}
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400">
            Active DCs
          </div>
        </div>

        <div className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <div className="flex items-center justify-center mb-2">
            <Activity className="w-6 h-6 text-green-500" />
          </div>
          <div className="text-2xl font-bold text-gray-900 dark:text-white">
            {stats.total_tasks_processed.toLocaleString()}
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400">
            Tasks Processed
          </div>
        </div>

        <div className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <div className="flex items-center justify-center mb-2">
            <Clock className="w-6 h-6 text-yellow-500" />
          </div>
          <div className="text-2xl font-bold text-gray-900 dark:text-white">
            {stats.average_response_time.toFixed(1)}s
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400">
            Avg Response
          </div>
        </div>

        <div className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <div className="flex items-center justify-center mb-2">
            <TrendingUp className="w-6 h-6 text-purple-500" />
          </div>
          <div className="text-2xl font-bold text-gray-900 dark:text-white">
            {Math.floor(stats.system_uptime)}h
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400">
            System Uptime
          </div>
        </div>
      </div>

      {/* Performance Chart */}
      <div className="mb-6">
        <h4 className="text-md font-medium mb-4 text-gray-900 dark:text-white">
          Resource Utilization vs Targets
        </h4>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={performanceData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis domain={[0, 100]} />
            <Tooltip formatter={(value: number) => [`${value}%`, 'Usage']} />
            <Bar dataKey="value" fill="#10B981" name="Current" />
            <Bar dataKey="target" fill="#E5E7EB" name="Target" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Additional Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h4 className="text-md font-medium mb-3 text-gray-900 dark:text-white">
            ML Model Performance
          </h4>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">Model Accuracy</span>
              <span className="font-semibold text-gray-900 dark:text-white">
                {stats.ml_model_accuracy ? `${(stats.ml_model_accuracy * 100).toFixed(1)}%` : 'N/A'}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">Last Retrained</span>
              <span className="text-sm text-gray-900 dark:text-white">
                {stats.last_model_update ? new Date(stats.last_model_update).toLocaleDateString() : 'N/A'}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">Prediction Confidence</span>
              <span className="font-semibold text-green-600">85.2%</span>
            </div>
          </div>
        </div>

        <div>
          <h4 className="text-md font-medium mb-3 text-gray-900 dark:text-white">
            Task Queue Status
          </h4>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">Tasks in Queue</span>
              <span className="font-semibold text-gray-900 dark:text-white">
                {stats.tasks_in_queue}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">Processing Rate</span>
              <span className="font-semibold text-gray-900 dark:text-white">
                {(stats.total_tasks_processed / Math.max(stats.system_uptime, 1)).toFixed(1)}/hour
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">Queue Health</span>
              <span className={`font-semibold ${
                stats.tasks_in_queue < 5 ? 'text-green-600' : 
                stats.tasks_in_queue < 15 ? 'text-yellow-600' : 'text-red-600'
              }`}>
                {stats.tasks_in_queue < 5 ? 'Healthy' : 
                 stats.tasks_in_queue < 15 ? 'Moderate' : 'High Load'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
