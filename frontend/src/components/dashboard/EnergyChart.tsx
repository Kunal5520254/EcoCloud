'use client';

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { EnergyReport } from '@/lib/api';
import { Zap, TrendingDown } from 'lucide-react';

interface EnergyChartProps {
  energyReport?: EnergyReport;
  isLoading: boolean;
  showDetails?: boolean;
}

const COLORS = ['#10B981', '#3B82F6', '#F59E0B', '#EF4444', '#8B5CF6'];

export function EnergyChart({ energyReport, isLoading, showDetails = false }: EnergyChartProps) {
  if (isLoading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 h-full flex flex-col border border-gray-200 dark:border-gray-700">
        <div className="animate-pulse h-full flex flex-col">
          <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-48 mb-4"></div>
          <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded"></div>
        </div>
      </div>
    );
  }

  if (!energyReport) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 h-full flex flex-col border border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-2 mb-4">
          <div className="p-2 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-lg shadow-md">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Energy Analytics</h3>
        </div>
        <div className="flex-1 flex items-center justify-center text-gray-500">
          No energy data available
        </div>
      </div>
    );
  }

  // Prepare pie chart data
  const pieData = Object.entries(energyReport.energy_by_dc).map(([dcId, energy], index) => ({
    name: dcId,
    value: energy,
    color: COLORS[index % COLORS.length]
  }));

  // Generate sample time series data for demonstration
  const timeSeriesData = Array.from({ length: 24 }, (_, i) => ({
    hour: `${i}:00`,
    consumption: Math.random() * 500 + 200,
    efficiency: Math.random() * 0.3 + 0.7
  }));

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 h-full flex flex-col border border-gray-200 dark:border-gray-700">
      <div className="flex items-center justify-between mb-6 flex-shrink-0">
        <div className="flex items-center space-x-2">
          <div className="p-2 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-lg shadow-md">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Energy Analytics
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Power consumption & efficiency
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 px-3 py-1 rounded-full">
          <TrendingDown className="w-4 h-4" />
          <span className="text-sm font-medium">
            {energyReport.energy_savings.toFixed(1)}% saved
          </span>
        </div>
      </div>

      {showDetails ? (
        <div className="space-y-6">
          {/* Summary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                {energyReport.total_energy_consumed.toFixed(1)}
              </div>
              <div className="text-sm text-gray-500">kWh Total</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                {energyReport.peak_consumption.toFixed(0)}
              </div>
              <div className="text-sm text-gray-500">W Peak</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {energyReport.energy_savings.toFixed(1)}%
              </div>
              <div className="text-sm text-gray-500">Saved</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                {energyReport.carbon_footprint.toFixed(1)}
              </div>
              <div className="text-sm text-gray-500">kg CO₂</div>
            </div>
          </div>

          {/* Time Series Chart */}
          <div>
            <h4 className="text-md font-medium mb-3">24-Hour Consumption Trend</h4>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={timeSeriesData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="hour" />
                <YAxis />
                <Tooltip />
                <Line 
                  type="monotone" 
                  dataKey="consumption" 
                  stroke="#10B981" 
                  strokeWidth={2}
                  name="Power (W)"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Pie Chart */}
          <div>
            <h4 className="text-md font-medium mb-3">Energy by Data Center</h4>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={40}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number) => [`${value.toFixed(2)} kWh`, 'Energy']} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Stats */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">Total Consumption</span>
              <span className="font-semibold">{energyReport.total_energy_consumed.toFixed(2)} kWh</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">Peak Power</span>
              <span className="font-semibold">{energyReport.peak_consumption.toFixed(0)} W</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">Efficiency</span>
              <span className="font-semibold">{(energyReport.average_efficiency * 100).toFixed(1)}%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">Carbon Footprint</span>
              <span className="font-semibold">{energyReport.carbon_footprint.toFixed(1)} kg CO₂</span>
            </div>
            <div className="flex justify-between items-center text-green-600">
              <span className="text-sm">Energy Savings</span>
              <span className="font-semibold">{energyReport.energy_savings.toFixed(1)}%</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
