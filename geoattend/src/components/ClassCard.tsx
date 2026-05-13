import React from 'react';
import { ClockIcon, MapPinIcon, UserIcon } from 'lucide-react';
import { Class } from '../data/mockData';
import { StatusBadge } from './StatusBadge';
interface ClassCardProps {
  classInfo: Class;
  onClick?: () => void;
}
export function ClassCard({ classInfo, onClick }: ClassCardProps) {
  return (
    <div
      onClick={onClick}
      className={`bg-white rounded-xl p-4 shadow-sm border border-gray-100 transition-all ${onClick ? 'cursor-pointer hover:shadow-md hover:border-primary/20' : ''}`}>
      
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="font-semibold text-gray-900">{classInfo.name}</h3>
          <p className="text-sm text-gray-500">{classInfo.code}</p>
        </div>
        <StatusBadge status={classInfo.status} />
      </div>

      <div className="space-y-2">
        <div className="flex items-center text-sm text-gray-600">
          <ClockIcon className="w-4 h-4 mr-2 text-gray-400" />
          {classInfo.time}
        </div>
        <div className="flex items-center text-sm text-gray-600">
          <MapPinIcon className="w-4 h-4 mr-2 text-gray-400" />
          {classInfo.room}
        </div>
        <div className="flex items-center text-sm text-gray-600">
          <UserIcon className="w-4 h-4 mr-2 text-gray-400" />
          {classInfo.instructor}
        </div>
      </div>
    </div>);

}