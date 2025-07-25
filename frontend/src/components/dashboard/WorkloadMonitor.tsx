'use client';

import { useQuery } from '@tanstack/react-query';
import { Activity, Cpu, HardDrive, Zap, Play, Square, TrendingUp } from 'lucide-react';

interface WorkloadTask {
  task_id: string;
  task_type: string;
  runtime: number;
  duration: number;
  progress: number;
  processes: number;
  threads: number;
}

interface WorkloadStatus {
  running: boolean;
  active_tasks: number;
  cpu_cores: number;
  total_memory_gb: number;
  tasks: WorkloadTask[];
}

export function WorkloadMonitor() {
  // Get workload status with frequent updates
  const { data: workloadStatus, isLoading } = useQuery<WorkloadStatus>({
    queryKey: ['workloadStatus'],
    queryFn: async () => {
      const response = await fetch('/api/workload/status');
      if (!response.ok) {
        throw new Error('Failed to fetch workload status');
      }
      return response.json();
    },
    refetchInterval: 1000, // Update every second for real-time monitoring
    staleTime: 0,
  });

  const getTaskTypeIcon = (taskType: string) => {
    switch (taskType) {
      case 'cpu_intensive': return <Cpu className="w-4 h-4" />;
      case 'memory_intensive': return <HardDrive className="w-4 h-4" />;
      case 'io_intensive': return <Activity className="w-4 h-4" />;
      default: return <Zap className="w-4 h-4" />;
    }
  };

  const getTaskTypeColor = (taskType: string) => {
    switch (taskType) {
      case 'cpu_intensive': return 'text-red-600 bg-red-100 dark:bg-red-900';
      case 'memory_intensive': return 'text-blue-600 bg-blue-100 dark:bg-blue-900';
      case 'io_intensive': return 'text-green-600 bg-green-100 dark:bg-green-900';
      default: return 'text-purple-600 bg-purple-100 dark:bg-purple-900';
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded mb-4"></div>
          <div className="space-y-3">
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded"></div>
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700 hover:shadow-xl transition-shadow duration-300">
      <div className="flex items-center space-x-3 mb-6">
        <div className="p-2 bg-gradient-to-r from-purple-400 to-pink-500 rounded-lg shadow-md">
          <TrendingUp className="w-5 h-5 text-white" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Workload Monitor
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Real-time task execution tracking
          </p>
        </div>
      </div>

      {/* System Status */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
          <div className="text-xs text-gray-600 dark:text-gray-400">Status</div>
          <div className={`text-sm font-bold ${workloadStatus?.running ? 'text-green-600' : 'text-red-600'}`}>
            {workloadStatus?.running ? 'Running' : 'Stopped'}
          </div>
        </div>
        <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
          <div className="text-xs text-gray-600 dark:text-gray-400">Active Tasks</div>
          <div className="text-sm font-bold text-gray-900 dark:text-white">
            {workloadStatus?.active_tasks || 0}
          </div>
        </div>
        <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
          <div className="text-xs text-gray-600 dark:text-gray-400">CPU Cores</div>
          <div className="text-sm font-bold text-gray-900 dark:text-white">
            {workloadStatus?.cpu_cores || 0}
          </div>
        </div>
        <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
          <div className="text-xs text-gray-600 dark:text-gray-400">Memory</div>
          <div className="text-sm font-bold text-gray-900 dark:text-white">
            {workloadStatus?.total_memory_gb?.toFixed(1) || 0} GB
          </div>
        </div>
      </div>

      {/* Active Tasks */}
      <div className="space-y-4">
        <h4 className="text-sm font-semibold text-gray-900 dark:text-white flex items-center">
          <Play className="w-4 h-4 mr-2 text-green-500" />
          Executing Tasks ({workloadStatus?.tasks?.length || 0})
        </h4>

        {workloadStatus?.tasks && workloadStatus.tasks.length > 0 ? (
          <div className="space-y-3 max-h-64 overflow-y-auto custom-scrollbar">
            {workloadStatus.tasks.map((task) => (
              <div key={task.task_id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <div className={`p-2 rounded-lg ${getTaskTypeColor(task.task_type)}`}>
                      {getTaskTypeIcon(task.task_type)}
                    </div>
                    <div>
                      <h5 className="font-medium text-gray-900 dark:text-white">
                        {task.task_id}
                      </h5>
                      <p className="text-sm text-gray-500 dark:text-gray-400 capitalize">
                        {task.task_type.replace('_', ' ')}
                      </p>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <div className="text-sm font-medium text-gray-900 dark:text-white">
                      {task.progress.toFixed(1)}%
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {formatTime(task.runtime)} / {formatTime(task.duration)}
                    </div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mb-3">
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                    <div 
                      className="bg-gradient-to-r from-green-400 to-blue-500 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${Math.min(100, task.progress)}%` }}
                    ></div>
                  </div>
                </div>

                {/* Resource Usage */}
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div className="flex items-center space-x-2">
                    <Cpu className="w-3 h-3 text-gray-400" />
                    <span className="text-gray-600 dark:text-gray-400">
                      {task.processes} processes
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Activity className="w-3 h-3 text-gray-400" />
                    <span className="text-gray-600 dark:text-gray-400">
                      {task.threads} threads
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <Square className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-500 dark:text-gray-400">
              No tasks currently executing
            </p>
            <p className="text-sm text-gray-400 dark:text-gray-500">
              Schedule tasks to see real-time workload execution
            </p>
          </div>
        )}
      </div>

      {/* Real-time Indicator */}
      <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between text-xs">
          <span className="text-gray-600 dark:text-gray-400">Real-time monitoring</span>
          <div className="flex items-center space-x-1">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span className="text-gray-700 dark:text-gray-300">Live updates</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default WorkloadMonitor;
