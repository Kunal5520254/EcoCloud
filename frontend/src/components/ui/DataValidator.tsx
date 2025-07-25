'use client';

import { AlertTriangle, CheckCircle, Info } from 'lucide-react';
import { DataCenterStatus, SystemStats } from '@/lib/api';

interface DataValidationResult {
  isValid: boolean;
  warnings: string[];
  errors: string[];
  info: string[];
}

export function validateDataCenterMetrics(metrics: DataCenterStatus[]): DataValidationResult {
  const warnings: string[] = [];
  const errors: string[] = [];
  const info: string[] = [];

  if (!metrics || metrics.length === 0) {
    errors.push('No data center metrics available');
    return { isValid: false, warnings, errors, info };
  }

  metrics.forEach((dc) => {
    // Validate CPU usage
    if (dc.cpu_usage < 0 || dc.cpu_usage > 100) {
      errors.push(`${dc.dc_name}: Invalid CPU usage (${dc.cpu_usage}%)`);
    } else if (dc.cpu_usage > 90) {
      warnings.push(`${dc.dc_name}: High CPU usage (${dc.cpu_usage.toFixed(2)}%)`);
    }

    // Validate memory usage
    if (dc.memory_usage < 0 || dc.memory_usage > 100) {
      errors.push(`${dc.dc_name}: Invalid memory usage (${dc.memory_usage}%)`);
    } else if (dc.memory_usage > 90) {
      warnings.push(`${dc.dc_name}: High memory usage (${dc.memory_usage.toFixed(2)}%)`);
    }

    // Validate power consumption
    if (dc.power_consumption < 0) {
      errors.push(`${dc.dc_name}: Invalid power consumption (${dc.power_consumption}W)`);
    } else if (dc.power_consumption > 1000) {
      warnings.push(`${dc.dc_name}: High power consumption (${dc.power_consumption.toFixed(2)}W)`);
    }

    // Check data freshness
    const lastUpdate = new Date(dc.last_update);
    const now = new Date();
    const timeDiff = now.getTime() - lastUpdate.getTime();
    
    if (timeDiff > 30000) { // More than 30 seconds
      warnings.push(`${dc.dc_name}: Data is stale (${Math.floor(timeDiff / 1000)}s old)`);
    } else if (timeDiff < 5000) { // Less than 5 seconds
      info.push(`${dc.dc_name}: Real-time data (${Math.floor(timeDiff / 1000)}s ago)`);
    }

    // Validate active tasks
    if (dc.active_tasks < 0) {
      errors.push(`${dc.dc_name}: Invalid active tasks count (${dc.active_tasks})`);
    }
  });

  const isValid = errors.length === 0;
  return { isValid, warnings, errors, info };
}

export function validateSystemStats(stats: SystemStats): DataValidationResult {
  const warnings: string[] = [];
  const errors: string[] = [];
  const info: string[] = [];

  if (!stats) {
    errors.push('No system statistics available');
    return { isValid: false, warnings, errors, info };
  }

  // Validate data center counts
  if (stats.active_data_centers > stats.total_data_centers) {
    errors.push('Active data centers cannot exceed total data centers');
  }

  // Validate ML model accuracy
  if (stats.ml_model_accuracy !== undefined) {
    if (stats.ml_model_accuracy < 0 || stats.ml_model_accuracy > 1) {
      errors.push(`Invalid ML model accuracy (${stats.ml_model_accuracy})`);
    } else if (stats.ml_model_accuracy < 0.7) {
      warnings.push(`Low ML model accuracy (${(stats.ml_model_accuracy * 100).toFixed(1)}%)`);
    } else if (stats.ml_model_accuracy > 0.9) {
      info.push(`High ML model accuracy (${(stats.ml_model_accuracy * 100).toFixed(1)}%)`);
    }
  }

  // Validate response time
  if (stats.average_response_time < 0) {
    errors.push(`Invalid average response time (${stats.average_response_time}s)`);
  } else if (stats.average_response_time > 5) {
    warnings.push(`High average response time (${stats.average_response_time.toFixed(2)}s)`);
  }

  const isValid = errors.length === 0;
  return { isValid, warnings, errors, info };
}

interface DataValidationDisplayProps {
  validation: DataValidationResult;
  className?: string;
}

export function DataValidationDisplay({ validation, className = '' }: DataValidationDisplayProps) {
  if (validation.errors.length === 0 && validation.warnings.length === 0 && validation.info.length === 0) {
    return null;
  }

  return (
    <div className={`space-y-2 ${className}`}>
      {/* Errors */}
      {validation.errors.map((error, index) => (
        <div key={`error-${index}`} className="flex items-start space-x-3 p-4 bg-red-50 dark:bg-red-900/50 border-l-4 border-red-500 rounded-r-lg shadow-sm">
          <AlertTriangle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
          <div>
            <div className="text-sm font-medium text-red-800 dark:text-red-200">Error</div>
            <div className="text-sm text-red-700 dark:text-red-300 mt-1">{error}</div>
          </div>
        </div>
      ))}

      {/* Warnings */}
      {validation.warnings.map((warning, index) => (
        <div key={`warning-${index}`} className="flex items-start space-x-3 p-4 bg-yellow-50 dark:bg-yellow-900/50 border-l-4 border-yellow-500 rounded-r-lg shadow-sm">
          <AlertTriangle className="w-5 h-5 text-yellow-500 mt-0.5 flex-shrink-0" />
          <div>
            <div className="text-sm font-medium text-yellow-800 dark:text-yellow-200">Warning</div>
            <div className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">{warning}</div>
          </div>
        </div>
      ))}

      {/* Info */}
      {validation.info.map((info, index) => (
        <div key={`info-${index}`} className="flex items-start space-x-3 p-4 bg-blue-50 dark:bg-blue-900/50 border-l-4 border-blue-500 rounded-r-lg shadow-sm">
          <Info className="w-5 h-5 text-blue-500 mt-0.5 flex-shrink-0" />
          <div>
            <div className="text-sm font-medium text-blue-800 dark:text-blue-200">Information</div>
            <div className="text-sm text-blue-700 dark:text-blue-300 mt-1">{info}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

// Compact validation indicator
export function DataValidationIndicator({ validation, className = '' }: DataValidationDisplayProps) {
  const hasErrors = validation.errors.length > 0;
  const hasWarnings = validation.warnings.length > 0;
  const hasInfo = validation.info.length > 0;

  if (!hasErrors && !hasWarnings && !hasInfo) {
    return (
      <div className={`flex items-center space-x-1 text-green-600 dark:text-green-400 ${className}`}>
        <CheckCircle size={12} />
        <span className="text-xs">Data Valid</span>
      </div>
    );
  }

  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      {hasErrors && (
        <div className="flex items-center space-x-1 text-red-600 dark:text-red-400">
          <AlertTriangle size={12} />
          <span className="text-xs">{validation.errors.length} error{validation.errors.length !== 1 ? 's' : ''}</span>
        </div>
      )}
      {hasWarnings && (
        <div className="flex items-center space-x-1 text-yellow-600 dark:text-yellow-400">
          <AlertTriangle size={12} />
          <span className="text-xs">{validation.warnings.length} warning{validation.warnings.length !== 1 ? 's' : ''}</span>
        </div>
      )}
      {hasInfo && !hasErrors && !hasWarnings && (
        <div className="flex items-center space-x-1 text-blue-600 dark:text-blue-400">
          <Info size={12} />
          <span className="text-xs">{validation.info.length} info</span>
        </div>
      )}
    </div>
  );
}
