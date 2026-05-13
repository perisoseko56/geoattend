import React, { useMemo, useState } from 'react';
import { Layout } from '../components/Layout';
import { useAttendance } from '../context/AttendanceContext';
import { StatusBadge } from '../components/StatusBadge';
import { CalendarIcon, FilterIcon } from 'lucide-react';
import { motion } from 'framer-motion';
export function History() {
  const { records } = useAttendance();
  const [selectedClass, setSelectedClass] = useState<string>('all');
  // Derive unique classes from the records returned by the API
  const classOptions = useMemo(() => {
    const map = new Map<string, string>();
    records.forEach((r) => map.set(r.classId, r.className));
    return Array.from(map.entries()).map(([id, name]) => ({
      id,
      name
    }));
  }, [records]);
  const filteredHistory =
  selectedClass === 'all' ?
  records :
  records.filter((record) => record.classId === selectedClass);
  // Group by date
  const groupedHistory = filteredHistory.reduce(
    (acc, record) => {
      if (!acc[record.date]) acc[record.date] = [];
      acc[record.date].push(record);
      return acc;
    },
    {} as Record<string, typeof records>
  );
  return (
    <Layout>
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">History</h1>

          <div className="relative">
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="appearance-none bg-white border border-gray-200 text-gray-700 py-2 pl-4 pr-10 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent shadow-sm">
              
              <option value="all">All Classes</option>
              {classOptions.map((c) =>
              <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              )}
            </select>
            <FilterIcon className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        <div className="space-y-6">
          {Object.entries(groupedHistory).map(
            ([date, dateRecords], groupIndex) => {
              const dateObj = new Date(date);
              const formattedDate = dateObj.toLocaleDateString('en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric'
              });
              return (
                <motion.div
                  key={date}
                  initial={{
                    opacity: 0,
                    y: 10
                  }}
                  animate={{
                    opacity: 1,
                    y: 0
                  }}
                  transition={{
                    delay: groupIndex * 0.05
                  }}>
                  
                  <h3 className="text-sm font-semibold text-gray-500 mb-3 flex items-center">
                    <CalendarIcon className="w-4 h-4 mr-2" />
                    {formattedDate}
                  </h3>

                  <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                    {dateRecords.map((record, index) =>
                    <div
                      key={record.id}
                      className={`p-4 flex items-center justify-between ${index !== dateRecords.length - 1 ? 'border-b border-gray-50' : ''}`}>
                      
                        <div>
                          <p className="font-semibold text-gray-900 text-sm">
                            {record.className}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            {record.time}
                            {record.distanceMeters !== undefined &&
                          <span className="ml-2 text-green-600">
                                · {record.distanceMeters.toFixed(1)}m from class
                              </span>
                          }
                          </p>
                        </div>
                        <StatusBadge status={record.status} />
                      </div>
                    )}
                  </div>
                </motion.div>);

            }
          )}

          {filteredHistory.length === 0 &&
          <div className="text-center py-10 text-gray-500">
              No attendance records found for this selection.
            </div>
          }
        </div>
      </div>
    </Layout>);

}