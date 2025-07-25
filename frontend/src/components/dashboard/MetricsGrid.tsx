'use client';

import { Activity, Zap, Server, TrendingUp, Clock, Cpu } from 'lucide-react';
import { DataCenterStatus, SystemStats, EnergyReport } from '@/lib/api';

interface MetricsGridProps {
  liveMetrics?: DataCenterStatus[];
  systemStats?: SystemStats;
  energyReport?: EnergyReport;
  isLoading: boolean;
}

interface MetricCardProps {
  title: string;
  value: string | number;
  change?: string;
  changeType?: 'positive' | 'negative' | 'neutral';
  icon: React.ComponentType<{ size?: number; className?: string }>;
  color: string;
  isLoading?: boolean;
}

function MetricCard({ title, value, change, changeType, icon: Icon, color, isLoading }: MetricCardProps) {
  if (isLoading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
        <div className="animate-pulse">
          <div className="flex items-center justify-between mb-4">
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-24"></div>
            <div className={`w-12 h-12 ${color} rounded-xl`}></div>
          </div>
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-16 mb-2"></div>
          <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-20"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 hover:shadow-xl transition-all duration-300 border border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 group h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400 group-hover:text-gray-700 dark:group-hover:text-gray-300 transition-colors">
          {title}
        </h3>
        <div className={`p-3 ${color} rounded-xl shadow-md group-hover:scale-110 transition-transform duration-300 flex-shrink-0`}>
          <Icon size={20} className="text-white" />
        </div>
      </div>

      <div className="flex-1 flex flex-col justify-between">
        <p className="text-2xl font-bold text-gray-900 dark:text-white group-hover:text-gray-800 dark:group-hover:text-gray-100 transition-colors mb-2">
          {typeof value === 'number' ? value.toLocaleString() : value}
        </p>

        {change && (
          <div className="flex justify-end">
            <span className={`text-xs font-medium px-3 py-1 rounded-full inline-flex items-center ${
              changeType === 'positive' ? 'text-green-700 bg-green-100 dark:text-green-300 dark:bg-green-900' :
              changeType === 'negative' ? 'text-red-700 bg-red-100 dark:text-red-300 dark:bg-red-900' :
              'text-gray-700 bg-gray-100 dark:text-gray-300 dark:bg-gray-700'
            }`}>
              {change}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export function MetricsGrid({ liveMetrics, systemStats, energyReport, isLoading }: MetricsGridProps) {
  // Filter only online data centers with aggressive real-time detection
  const parseTimestamp = (timestamp: string) => {
    let dateStr = timestamp;
    if (!dateStr.endsWith('Z') && !dateStr.includes('+') && !dateStr.includes('-', 10)) {
      dateStr = timestamp + 'Z'; // Assume UTC if no timezone specified
    }
    return new Date(dateStr);
  };

  const now = new Date();
  const onlineDataCenters = liveMetrics?.filter(dc => {
    const lastUpdate = parseTimestamp(dc.last_update);
    const timeDiff = (now.getTime() - lastUpdate.getTime()) / 1000;
    const isOnline = timeDiff <= 30; // Consider online if updated within 30 seconds (aggressive)
    console.log(`[METRICS] DC ${dc.dc_id}: TimeDiff: ${timeDiff}s, Online: ${isOnline}`);
    return isOnline;
  }) || [];

  // Calculate exact aggregate metrics with precision - only from online DCs
  const totalCpuUsage = onlineDataCenters.reduce((sum, dc) => sum + dc.cpu_usage, 0);
  const avgCpuUsage = onlineDataCenters.length ? Number((totalCpuUsage / onlineDataCenters.length).toFixed(1)) : 0;

  const totalMemoryUsage = onlineDataCenters.reduce((sum, dc) => sum + dc.memory_usage, 0);
  const avgMemoryUsage = onlineDataCenters.length ? Number((totalMemoryUsage / onlineDataCenters.length).toFixed(1)) : 0;

  const totalPowerConsumption = onlineDataCenters.reduce((sum, dc) => sum + dc.power_consumption, 0);
  const exactPowerConsumption = Number(totalPowerConsumption.toFixed(1));

  const activeTasks = onlineDataCenters.reduce((sum, dc) => sum + dc.active_tasks, 0);

  // Calculate metrics based on all data centers (for capacity) vs online (for usage)
  const totalCores = liveMetrics?.reduce((sum, dc) => sum + dc.total_cores, 0) || 0;
  const totalMemoryGB = liveMetrics?.reduce((sum, dc) => sum + dc.total_memory_gb, 0) || 0;
  const onlineCores = onlineDataCenters.reduce((sum, dc) => sum + dc.total_cores, 0);

  // Real efficiency calculation
  const resourceUtilization = onlineDataCenters.length > 0 ?
    ((totalCpuUsage / onlineDataCenters.length) + (totalMemoryUsage / onlineDataCenters.length)) / 200 : 0;
  const actualEfficiency = totalPowerConsumption > 0 ? resourceUtilization / (totalPowerConsumption / 1000) : 0;

  const metrics = [
    {
      title: 'Online Data Centers',
      value: onlineDataCenters.length,
      change: `${liveMetrics?.length || 0} total`,
      changeType: onlineDataCenters.length === liveMetrics?.length ? 'positive' : 'negative' as const,
      icon: Server,
      color: 'bg-blue-500'
    },
    {
      title: 'Average CPU Usage',
      value: onlineDataCenters.length > 0 ? `${avgCpuUsage}%` : 'N/A',
      change: onlineDataCenters.length > 0 ?
        (avgCpuUsage > 70 ? 'High Load' : avgCpuUsage > 40 ? 'Medium Load' : 'Normal Load') :
        'No online DCs',
      changeType: onlineDataCenters.length === 0 ? 'negative' :
        avgCpuUsage > 70 ? 'negative' : avgCpuUsage > 40 ? 'neutral' : 'positive',
      icon: Cpu,
      color: 'bg-purple-500'
    },
    {
      title: 'Average Memory Usage',
      value: onlineDataCenters.length > 0 ? `${avgMemoryUsage}%` : 'N/A',
      change: onlineDataCenters.length > 0 ?
        (avgMemoryUsage > 80 ? 'High Usage' : avgMemoryUsage > 50 ? 'Medium Usage' : 'Normal Usage') :
        'No online DCs',
      changeType: onlineDataCenters.length === 0 ? 'negative' :
        avgMemoryUsage > 80 ? 'negative' : avgMemoryUsage > 50 ? 'neutral' : 'positive',
      icon: Activity,
      color: 'bg-green-500'
    },
    {
      title: 'Power Consumption',
      value: onlineDataCenters.length > 0 ? `${exactPowerConsumption}W` : '0W',
      change: energyReport ? `${energyReport.energy_savings.toFixed(1)}% saved` :
        `${onlineCores}/${totalCores} cores online`,
      changeType: onlineDataCenters.length > 0 ? 'positive' : 'negative' as const,
      icon: Zap,
      color: 'bg-yellow-500'
    },
    {
      title: 'Active Tasks',
      value: activeTasks,
      change: systemStats ? `${systemStats.total_tasks_processed} processed` :
        `${onlineDataCenters.length} DCs online`,
      changeType: activeTasks > 0 ? 'positive' : 'neutral' as const,
      icon: Clock,
      color: 'bg-indigo-500'
    },
    {
      title: 'System Efficiency',
      value: energyReport ? `${(energyReport.average_efficiency * 100).toFixed(1)}%` : `${(actualEfficiency * 100).toFixed(1)}%`,
      change: energyReport ? `${energyReport.carbon_footprint.toFixed(1)}kg CO₂` : `${totalMemoryGB.toFixed(0)}GB RAM`,
      changeType: 'positive' as const,
      icon: TrendingUp,
      color: 'bg-emerald-500'
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6 auto-rows-fr">
      {metrics.map((metric, index) => (
        <MetricCard
          key={index}
          title={metric.title}
          value={metric.value}
          change={metric.change}
          changeType={metric.changeType as 'positive' | 'negative' | 'neutral'}
          icon={metric.icon}
          color={metric.color}
          isLoading={isLoading}
        />
      ))}
    </div>
  );
}
