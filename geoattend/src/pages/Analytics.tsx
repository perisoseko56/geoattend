import React from 'react';
import { Layout } from '../components/Layout';
import { useAttendance } from '../context/AttendanceContext';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line } from
'recharts';
import { motion } from 'framer-motion';
export function Analytics() {
  const { stats } = useAttendance();
  return (
    <Layout>
      <div className="p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Analytics</h1>

        {/* Overall Progress — LIVE */}
        <motion.div
          initial={{
            opacity: 0,
            scale: 0.95
          }}
          animate={{
            opacity: 1,
            scale: 1
          }}
          className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6 flex flex-col items-center justify-center text-center">
          
          <h2 className="text-sm font-semibold text-gray-500 mb-4">
            Overall Attendance
          </h2>
          <div className="relative w-32 h-32 flex items-center justify-center mb-2">
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="64"
                cy="64"
                r="56"
                stroke="currentColor"
                strokeWidth="12"
                fill="transparent"
                className="text-gray-100" />
              
              <circle
                cx="64"
                cy="64"
                r="56"
                stroke="currentColor"
                strokeWidth="12"
                fill="transparent"
                strokeDasharray={351.85}
                strokeDashoffset={
                351.85 - 351.85 * stats.overallPercentage / 100
                }
                className="text-primary transition-all duration-1000 ease-out" />
              
            </svg>
            <div className="absolute inset-0 flex items-center justify-center flex-col">
              <span className="text-3xl font-bold text-gray-900">
                {stats.overallPercentage}%
              </span>
            </div>
          </div>
          <p className="text-sm text-gray-500">Target: 80%</p>
        </motion.div>

        {/* Summary Cards — LIVE */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
            <p className="text-xs text-gray-500 mb-1">Total Classes</p>
            <p className="text-xl font-bold text-gray-900">
              {stats.totalClasses}
            </p>
          </div>
          <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
            <p className="text-xs text-gray-500 mb-1">Present</p>
            <p className="text-xl font-bold text-success">
              {stats.presentCount}
            </p>
          </div>
          <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
            <p className="text-xs text-gray-500 mb-1">Absent</p>
            <p className="text-xl font-bold text-red-500">
              {stats.absentCount}
            </p>
          </div>
          <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
            <p className="text-xs text-gray-500 mb-1">Late</p>
            <p className="text-xl font-bold text-yellow-500">
              {stats.lateCount}
            </p>
          </div>
        </div>

        {/* Weekly Trend */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 mb-6">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">
            Recent Trend
          </h2>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.weeklyTrend}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#f1f5f9" />
                
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{
                    fontSize: 12,
                    fill: '#64748b'
                  }}
                  dy={10} />
                
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{
                    fontSize: 12,
                    fill: '#64748b'
                  }}
                  dx={-10}
                  domain={[0, 100]} />
                
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: 'none',
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                  }}
                  formatter={(value) => [`${value}%`, 'Attendance']} />
                
                <Line
                  type="monotone"
                  dataKey="rate"
                  stroke="#1e3a5f"
                  strokeWidth={3}
                  dot={{
                    r: 4,
                    fill: '#1e3a5f',
                    strokeWidth: 2,
                    stroke: '#fff'
                  }}
                  activeDot={{
                    r: 6
                  }} />
                
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Class Attendance Chart */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 mb-6">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">By Class</h2>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.classAttendance}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#f1f5f9" />
                
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{
                    fontSize: 12,
                    fill: '#64748b'
                  }}
                  dy={10} />
                
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{
                    fontSize: 12,
                    fill: '#64748b'
                  }}
                  dx={-10}
                  domain={[0, 100]} />
                
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: 'none',
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                  }}
                  cursor={{
                    fill: '#f8fafc'
                  }}
                  formatter={(value) => [`${value}%`, 'Attendance']} />
                
                <Bar
                  dataKey="rate"
                  fill="#1e3a5f"
                  radius={[4, 4, 0, 0]}
                  barSize={30} />
                
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </Layout>);

}