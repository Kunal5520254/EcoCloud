'use client';

import { Calendar, Clock, Cpu, HardDrive, Zap, CheckCircle, AlertCircle, X, Play, RotateCcw } from 'lucide-react';
import { TaskAssignment, api } from '@/lib/api';
import { formatDistanceToNow } from 'date-fns';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

interface TaskAssignmentsProps {
  assignments: TaskAssignment[];
  isLoading: boolean;
  showDetails?: boolean;
}

interface TaskAssignmentCardProps {
  assignment: TaskAssignment;
  showDetails?: boolean;
  onTaskUpdate?: () => void;
}

function TaskAssignmentCard({ assignment, showDetails, onTaskUpdate }: TaskAssignmentCardProps) {
  const [isUpdating, setIsUpdating] = useState(false);
  const queryClient = useQueryClient();

  // Mutation for removing task
  const removeTaskMutation = useMutation({
    mutationFn: (taskId: string) => api.removeTask(taskId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['taskAssignments'] });
      onTaskUpdate?.();
    },
    onError: (error) => {
      console.error('Failed to remove task:', error);
    }
  });

  // Mutation for updating task status
  const updateStatusMutation = useMutation({
    mutationFn: ({ taskId, status }: { taskId: string; status: string }) =>
      api.updateTaskStatus(taskId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['taskAssignments'] });
      onTaskUpdate?.();
    },
    onError: (error) => {
      console.error('Failed to update task status:', error);
    }
  });

  const handleRemoveTask = async () => {
    if (window.confirm(`Are you sure you want to cancel task ${assignment.task_id}?`)) {
      setIsUpdating(true);
      try {
        await removeTaskMutation.mutateAsync(assignment.task_id);
      } finally {
        setIsUpdating(false);
      }
    }
  };

  const handleStatusUpdate = async (newStatus: string) => {
    setIsUpdating(true);
    try {
      await updateStatusMutation.mutateAsync({
        taskId: assignment.task_id,
        status: newStatus
      });
    } finally {
      setIsUpdating(false);
    }
  };
  const getTaskTypeIcon = (taskType: string) => {
    switch (taskType) {
      case 'cpu_intensive': return <Cpu className="w-4 h-4" />;
      case 'memory_intensive': return <HardDrive className="w-4 h-4" />;
      case 'io_intensive': return <Calendar className="w-4 h-4" />;
      default: return <Zap className="w-4 h-4" />;
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-600 bg-green-100 dark:bg-green-900';
    if (confidence >= 0.6) return 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900';
    return 'text-red-600 bg-red-100 dark:bg-red-900';
  };

  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'running': return 'text-blue-600 bg-blue-100 dark:bg-blue-900';
      case 'completed': return 'text-green-600 bg-green-100 dark:bg-green-900';
      case 'cancelled': return 'text-gray-600 bg-gray-100 dark:bg-gray-900';
      case 'failed': return 'text-red-600 bg-red-100 dark:bg-red-900';
      default: return 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900';
    }
  };

  const getStatusIcon = (status?: string) => {
    switch (status) {
      case 'running': return <Play className="w-3 h-3" />;
      case 'completed': return <CheckCircle className="w-3 h-3" />;
      case 'cancelled': return <X className="w-3 h-3" />;
      case 'failed': return <AlertCircle className="w-3 h-3" />;
      default: return <Clock className="w-3 h-3" />;
    }
  };

  const timeAgo = formatDistanceToNow(new Date(assignment.assignment_timestamp), { addSuffix: true });

  return (
    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
            {getTaskTypeIcon(assignment.task_id.includes('CPU') ? 'cpu_intensive' : 'balanced')}
          </div>
          <div>
            <h4 className="font-medium text-gray-900 dark:text-white">
              {assignment.task_id}
            </h4>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Assigned to {assignment.assigned_dc_name}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <div className={`px-2 py-1 rounded-full text-xs font-medium flex items-center space-x-1 ${getStatusColor(assignment.status)}`}>
            {getStatusIcon(assignment.status)}
            <span>{assignment.status || 'assigned'}</span>
          </div>
          <div className={`px-2 py-1 rounded-full text-xs font-medium ${getConfidenceColor(assignment.confidence)}`}>
            {(assignment.confidence * 100).toFixed(0)}%
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-3 text-sm">
        <div className="flex items-center space-x-2">
          <Zap className="w-4 h-4 text-gray-400" />
          <span className="text-gray-600 dark:text-gray-400">
            {Number(assignment.predicted_energy).toFixed(2)}W predicted
          </span>
        </div>
        <div className="flex items-center space-x-2">
          <Clock className="w-4 h-4 text-gray-400" />
          <span className="text-gray-600 dark:text-gray-400">
            {Math.floor(assignment.predicted_completion_time / 60)}m {assignment.predicted_completion_time % 60}s
          </span>
        </div>
      </div>

      {showDetails && (
        <div className="mb-3">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {assignment.reasoning}
          </p>
          {assignment.alternative_dcs && assignment.alternative_dcs.length > 0 && (
            <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
              Alternatives: {assignment.alternative_dcs.join(', ')}
            </p>
          )}
        </div>
      )}

      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-500 dark:text-gray-400">{timeAgo}</span>

        {/* Action Buttons */}
        <div className="flex items-center space-x-2">
          {assignment.status === 'assigned' && (
            <button
              onClick={() => handleStatusUpdate('running')}
              disabled={isUpdating}
              className="flex items-center space-x-1 px-2 py-1 text-xs bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-md transition-colors disabled:opacity-50"
            >
              <Play className="w-3 h-3" />
              <span>Start</span>
            </button>
          )}

          {assignment.status === 'running' && (
            <button
              onClick={() => handleStatusUpdate('completed')}
              disabled={isUpdating}
              className="flex items-center space-x-1 px-2 py-1 text-xs bg-green-100 hover:bg-green-200 text-green-700 rounded-md transition-colors disabled:opacity-50"
            >
              <CheckCircle className="w-3 h-3" />
              <span>Complete</span>
            </button>
          )}

          {(assignment.status === 'assigned' || assignment.status === 'running') && (
            <button
              onClick={handleRemoveTask}
              disabled={isUpdating}
              className="flex items-center space-x-1 px-2 py-1 text-xs bg-red-100 hover:bg-red-200 text-red-700 rounded-md transition-colors disabled:opacity-50"
            >
              <X className="w-3 h-3" />
              <span>Cancel</span>
            </button>
          )}

          {(assignment.status === 'cancelled' || assignment.status === 'failed') && (
            <button
              onClick={() => handleStatusUpdate('assigned')}
              disabled={isUpdating}
              className="flex items-center space-x-1 px-2 py-1 text-xs bg-yellow-100 hover:bg-yellow-200 text-yellow-700 rounded-md transition-colors disabled:opacity-50"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Retry</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function TaskAssignments({ assignments, isLoading, showDetails = false }: TaskAssignmentsProps) {
  const queryClient = useQueryClient();

  const handleTaskUpdate = () => {
    // Refresh the assignments list immediately
    queryClient.invalidateQueries({ queryKey: ['taskAssignments'] });
    queryClient.invalidateQueries({ queryKey: ['liveMetrics'] });
    queryClient.invalidateQueries({ queryKey: ['systemStats'] });
  };

  // Get real-time count of different task statuses
  const getStatusCounts = () => {
    const counts = {
      assigned: 0,
      running: 0,
      completed: 0,
      cancelled: 0,
      failed: 0
    };

    assignments.forEach(task => {
      const status = task.status || 'assigned';
      if (status in counts) {
        counts[status as keyof typeof counts]++;
      }
    });

    return counts;
  };

  const statusCounts = getStatusCounts();
  if (isLoading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 h-full flex flex-col">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-48 mb-4"></div>
          <div className="space-y-3 flex-1">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-20 bg-gray-200 dark:bg-gray-700 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 h-full flex flex-col border border-gray-200 dark:border-gray-700">
      <div className="flex items-center justify-between mb-6 flex-shrink-0">
        <div className="flex items-center space-x-2">
          <div className="p-2 bg-gradient-to-r from-blue-400 to-blue-600 rounded-lg shadow-md">
            <Calendar className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Task Management
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Real-time task monitoring & control
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-sm text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded-full">
            {assignments.length} total
          </span>
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse-green"></div>
        </div>
      </div>

      {/* Real-time Status Summary */}
      <div className="grid grid-cols-5 gap-2 mb-4 flex-shrink-0">
        <div className="text-center p-2 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
          <div className="text-lg font-bold text-yellow-600 dark:text-yellow-400">{statusCounts.assigned}</div>
          <div className="text-xs text-yellow-600 dark:text-yellow-400">Assigned</div>
        </div>
        <div className="text-center p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
          <div className="text-lg font-bold text-blue-600 dark:text-blue-400">{statusCounts.running}</div>
          <div className="text-xs text-blue-600 dark:text-blue-400">Running</div>
        </div>
        <div className="text-center p-2 bg-green-50 dark:bg-green-900/20 rounded-lg">
          <div className="text-lg font-bold text-green-600 dark:text-green-400">{statusCounts.completed}</div>
          <div className="text-xs text-green-600 dark:text-green-400">Done</div>
        </div>
        <div className="text-center p-2 bg-gray-50 dark:bg-gray-900/20 rounded-lg">
          <div className="text-lg font-bold text-gray-600 dark:text-gray-400">{statusCounts.cancelled}</div>
          <div className="text-xs text-gray-600 dark:text-gray-400">Cancelled</div>
        </div>
        <div className="text-center p-2 bg-red-50 dark:bg-red-900/20 rounded-lg">
          <div className="text-lg font-bold text-red-600 dark:text-red-400">{statusCounts.failed}</div>
          <div className="text-xs text-red-600 dark:text-red-400">Failed</div>
        </div>
      </div>

      <div className="flex-1 flex flex-col">
        {assignments.length === 0 ? (
          <div className="flex-1 flex items-center justify-center text-center py-8">
            <div>
              <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                No Task Assignments
              </h4>
              <p className="text-gray-600 dark:text-gray-400">
                No tasks have been assigned yet.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3 flex-1 overflow-y-auto custom-scrollbar">
            {assignments.slice(0, showDetails ? assignments.length : 5).map((assignment) => (
              <TaskAssignmentCard
                key={assignment.task_id}
                assignment={assignment}
                showDetails={showDetails}
                onTaskUpdate={handleTaskUpdate}
              />
            ))}
          </div>
        )}
      </div>

      {!showDetails && assignments.length > 5 && (
        <div className="mt-4 text-center">
          <button className="text-blue-600 hover:text-blue-800 text-sm font-medium">
            View all {assignments.length} assignments
          </button>
        </div>
      )}
    </div>
  );
}
