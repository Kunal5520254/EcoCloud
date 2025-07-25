'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { Play, Zap, AlertCircle, CheckCircle, Loader2, RotateCcw, Settings } from 'lucide-react';
import { api, TaskAssignment } from '@/lib/api';

type TaskResult = TaskAssignment | { error: string };

export function TaskScheduler() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [lastResult, setLastResult] = useState<TaskResult | null>(null);
  const [autoScheduling, setAutoScheduling] = useState(false);
  const [schedulingInterval, setSchedulingInterval] = useState(10); // seconds
  const [taskCount, setTaskCount] = useState(0);
  const queryClient = useQueryClient();
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Get real-time task assignments for monitoring
  const { data: taskAssignments } = useQuery({
    queryKey: ['taskAssignments'],
    queryFn: () => api.getTaskAssignments(20),
    refetchInterval: 2000, // Refresh every 2 seconds
    staleTime: 0,
  });

  const scheduleTaskMutation = useMutation({
    mutationFn: api.scheduleTask,
    onSuccess: (result) => {
      setLastResult(result);
      setTaskCount(prev => prev + 1);
      // Invalidate and refetch task assignments immediately
      queryClient.invalidateQueries({ queryKey: ['taskAssignments'] });
      queryClient.invalidateQueries({ queryKey: ['liveMetrics'] });
      queryClient.invalidateQueries({ queryKey: ['systemStats'] });
    },
    onError: (error) => {
      console.error('Error scheduling task:', error);
      setLastResult({ error: error.message });
    }
  });

  const handleGenerateAndSchedule = useCallback(async () => {
    setIsGenerating(true);
    setLastResult(null);

    try {
      // Generate a sample task
      const sampleTask = api.generateSampleTask();

      // Add a small delay for better UX
      await new Promise(resolve => setTimeout(resolve, 500));

      // Schedule the task
      scheduleTaskMutation.mutate(sampleTask);
    } catch {
      setLastResult({ error: 'Failed to generate task' });
    } finally {
      setIsGenerating(false);
    }
  }, [scheduleTaskMutation]);

  // Auto-scheduling effect
  useEffect(() => {
    if (autoScheduling) {
      intervalRef.current = setInterval(() => {
        handleGenerateAndSchedule();
      }, schedulingInterval * 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [autoScheduling, schedulingInterval, handleGenerateAndSchedule]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  const isLoading = isGenerating || scheduleTaskMutation.isPending;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700 hover:shadow-xl transition-shadow duration-300">
      <div className="flex items-center space-x-3 mb-6">
        <div className="p-2 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-lg shadow-md">
          <Zap className="w-5 h-5 text-white" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            ML Task Scheduler
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Intelligent energy-efficient task assignment
          </p>
        </div>
      </div>

      <div className="space-y-6">
        {/* Description */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900 dark:to-indigo-900 border border-blue-200 dark:border-blue-800 rounded-xl p-6 shadow-inner">
          <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-3 flex items-center">
            <div className="w-2 h-2 bg-blue-500 rounded-full mr-2 animate-pulse"></div>
            How it works
          </h4>
          <p className="text-sm text-blue-800 dark:text-blue-200 leading-relaxed">
            The ML scheduler analyzes current data center loads, task requirements, and historical patterns
            to assign tasks to the most energy-efficient data center. Use manual or automatic scheduling below.
          </p>
        </div>

        {/* Real-time Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
            <div className="text-sm text-gray-600 dark:text-gray-400">Tasks Scheduled</div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white">{taskCount}</div>
          </div>
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
            <div className="text-sm text-gray-600 dark:text-gray-400">Recent Tasks</div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white">{taskAssignments?.length || 0}</div>
          </div>
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
            <div className="text-sm text-gray-600 dark:text-gray-400">Auto Scheduling</div>
            <div className={`text-2xl font-bold ${autoScheduling ? 'text-green-600' : 'text-gray-400'}`}>
              {autoScheduling ? 'ON' : 'OFF'}
            </div>
          </div>
        </div>

        {/* Auto-scheduling Controls */}
        <div className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900 dark:to-emerald-900 border border-green-200 dark:border-green-800 rounded-xl p-6">
          <h4 className="font-medium text-green-900 dark:text-green-100 mb-4 flex items-center">
            <Settings className="w-4 h-4 mr-2" />
            Auto-scheduling Settings
          </h4>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-green-800 dark:text-green-200">
                Automatic Scheduling
              </label>
              <button
                onClick={() => setAutoScheduling(!autoScheduling)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  autoScheduling ? 'bg-green-600' : 'bg-gray-300 dark:bg-gray-600'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    autoScheduling ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center space-x-4">
              <label className="text-sm font-medium text-green-800 dark:text-green-200">
                Interval (seconds):
              </label>
              <select
                value={schedulingInterval}
                onChange={(e) => setSchedulingInterval(Number(e.target.value))}
                className="px-3 py-1 border border-green-300 dark:border-green-700 rounded-md bg-white dark:bg-gray-800 text-green-900 dark:text-green-100"
                disabled={autoScheduling}
              >
                <option value={5}>5 seconds</option>
                <option value={10}>10 seconds</option>
                <option value={15}>15 seconds</option>
                <option value={30}>30 seconds</option>
                <option value={60}>1 minute</option>
              </select>
            </div>
          </div>
        </div>

        {/* Manual Scheduling Controls */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={handleGenerateAndSchedule}
            disabled={isLoading || autoScheduling}
            className="flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 disabled:from-gray-400 disabled:to-gray-500 text-white rounded-xl font-medium transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105 disabled:transform-none disabled:hover:scale-100"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              <>
                <Play className="w-5 h-5" />
                <span>Schedule Single Task</span>
              </>
            )}
          </button>

          <button
            onClick={() => {
              setLastResult(null);
              setTaskCount(0);
            }}
            className="flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-gray-500 to-gray-600 hover:from-gray-600 hover:to-gray-700 text-white rounded-xl font-medium transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
          >
            <RotateCcw className="w-5 h-5" />
            <span>Reset</span>
          </button>
        </div>

        {/* Result Display */}
        {lastResult && (
          <div className={`border rounded-lg p-4 ${
            'error' in lastResult
              ? 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900'
              : 'border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900'
          }`}>
            <div className="flex items-start space-x-3">
              {'error' in lastResult ? (
                <AlertCircle className="w-5 h-5 text-red-500 mt-0.5" />
              ) : (
                <CheckCircle className="w-5 h-5 text-green-500 mt-0.5" />
              )}

              <div className="flex-1">
                {'error' in lastResult ? (
                  <div>
                    <h4 className="font-medium text-red-900 dark:text-red-100 mb-1">
                      Scheduling Failed
                    </h4>
                    <p className="text-sm text-red-800 dark:text-red-200">
                      {'error' in lastResult ? lastResult.error : ''}
                    </p>
                  </div>
                ) : (
                  <div>
                    <h4 className="font-medium text-green-900 dark:text-green-100 mb-2">
                      Task Successfully Scheduled
                    </h4>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div>
                        <div className="space-y-1">
                          <div className="flex justify-between">
                            <span className="text-green-700 dark:text-green-300">Task ID:</span>
                            <span className="font-mono text-green-900 dark:text-green-100">
                              {'task_id' in lastResult ? lastResult.task_id : ''}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-green-700 dark:text-green-300">Assigned to:</span>
                            <span className="font-medium text-green-900 dark:text-green-100">
                              {'assigned_dc_name' in lastResult ? lastResult.assigned_dc_name : ''}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-green-700 dark:text-green-300">Confidence:</span>
                            <span className="font-medium text-green-900 dark:text-green-100">
                              {'confidence' in lastResult ? (lastResult.confidence * 100).toFixed(1) : '0'}%
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      <div>
                        <div className="space-y-1">
                          <div className="flex justify-between">
                            <span className="text-green-700 dark:text-green-300">Predicted Energy:</span>
                            <span className="font-medium text-green-900 dark:text-green-100">
                              {'predicted_energy' in lastResult ? lastResult.predicted_energy.toFixed(1) : '0'}W
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-green-700 dark:text-green-300">Est. Duration:</span>
                            <span className="font-medium text-green-900 dark:text-green-100">
                              {'predicted_completion_time' in lastResult ? `${Math.floor(lastResult.predicted_completion_time / 60)}m ${lastResult.predicted_completion_time % 60}s` : '0m 0s'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="mt-3 pt-3 border-t border-green-200 dark:border-green-800">
                      <p className="text-sm text-green-800 dark:text-green-200">
                        <strong>Reasoning:</strong> {'reasoning' in lastResult ? lastResult.reasoning : ''}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Instructions */}
        <div className="text-sm text-gray-600 dark:text-gray-400 space-y-2">
          <h4 className="font-medium text-gray-900 dark:text-white">
            What happens when you schedule a task:
          </h4>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>A random task is generated with realistic CPU, memory, and duration requirements</li>
            <li>The ML model analyzes current data center loads and predicts energy consumption</li>
            <li>The task is assigned to the most energy-efficient data center</li>
            <li>Real-time metrics are updated to reflect the new task assignment</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
