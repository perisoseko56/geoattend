import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  HomeIcon,
  CheckCircleIcon,
  ClockIcon,
  BarChart3Icon } from
'lucide-react';
export function BottomNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const navItems = [
  {
    path: '/dashboard',
    icon: HomeIcon,
    label: 'Home'
  },
  {
    path: '/mark-attendance',
    icon: CheckCircleIcon,
    label: 'Attendance'
  },
  {
    path: '/history',
    icon: ClockIcon,
    label: 'History'
  },
  {
    path: '/analytics',
    icon: BarChart3Icon,
    label: 'Analytics'
  }];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg z-50">
      <div className="max-w-md mx-auto px-4">
        <div className="flex items-center justify-around h-16">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`flex flex-col items-center justify-center flex-1 h-full transition-colors ${isActive ? 'text-primary' : 'text-gray-400 hover:text-gray-600'}`}>
                
                <Icon
                  className={`w-6 h-6 mb-1 ${isActive ? 'stroke-[2.5]' : 'stroke-2'}`} />
                
                <span
                  className={`text-xs ${isActive ? 'font-semibold' : 'font-medium'}`}>
                  
                  {item.label}
                </span>
              </button>);

          })}
        </div>
      </div>
    </nav>);

}