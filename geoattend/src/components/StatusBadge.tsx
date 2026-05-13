import React from 'react';
interface StatusBadgeProps {
  status: 'present' | 'absent' | 'late' | 'upcoming' | 'ongoing' | 'completed';
}
export function StatusBadge({ status }: StatusBadgeProps) {
  const styles = {
    present: 'bg-green-100 text-green-700 border-green-200',
    absent: 'bg-red-100 text-red-700 border-red-200',
    late: 'bg-yellow-100 text-yellow-700 border-yellow-200',
    upcoming: 'bg-blue-100 text-blue-700 border-blue-200',
    ongoing: 'bg-purple-100 text-purple-700 border-purple-200',
    completed: 'bg-gray-100 text-gray-700 border-gray-200'
  };
  const labels = {
    present: 'Present',
    absent: 'Absent',
    late: 'Late',
    upcoming: 'Upcoming',
    ongoing: 'Ongoing',
    completed: 'Completed'
  };
  return (
    <span
      className={`px-3 py-1 rounded-full text-xs font-medium border ${styles[status]}`}>
      
      {labels[status]}
    </span>);

}