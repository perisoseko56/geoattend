import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { ClassCard } from '../components/ClassCard';
import { useAuth } from '../context/AuthContext';
import { useAttendance } from '../context/AttendanceContext';
import { api } from '../lib/api';
import { Class, mapApiClass } from '../data/mockData';
import {
  CheckCircleIcon,
  TrendingUpIcon,
  CalendarIcon,
  LogOutIcon,
  LoaderIcon } from
'lucide-react';
import { motion } from 'framer-motion';
export function Dashboard() {
  const { user, logout } = useAuth();
  const { stats } = useAttendance();
  const navigate = useNavigate();
  const [classes, setClasses] = useState<Class[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    setIsLoading(true);
    api.
    getTodayClasses().
    then((data) => {
      const mapped = (data.classes || []).map(mapApiClass);
      setClasses(mapped);
      setError(null);
    }).
    catch((err) => {
      setError(err.message || 'Failed to load classes');
    }).
    finally(() => setIsLoading(false));
  }, []);
  const handleLogout = () => {
    logout();
    navigate('/');
  };
  return (
    <Layout>
      <motion.div
        initial={{
          opacity: 0
        }}
        animate={{
          opacity: 1
        }}
        transition={{
          duration: 0.3
        }}
        className="p-6 pb-8">
        
        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div className="flex items-center">
            <img
              src={
              user?.avatar || `https://i.pravatar.cc/150?u=${user?.studentId}`
              }
              alt={user?.name}
              className="w-14 h-14 rounded-full border-2 border-primary/20 mr-4" />
            
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Welcome back,
              </h1>
              <p className="text-lg text-primary font-semibold">{user?.name}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            aria-label="Logout">
            
            <LogOutIcon className="w-5 h-5 text-gray-600" />
          </button>
        </div>

        {/* Quick Stats — LIVE from backend */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <CalendarIcon className="w-5 h-5 text-primary mb-2" />
            <p className="text-2xl font-bold text-gray-900">{classes.length}</p>
            <p className="text-xs text-gray-500">Classes Today</p>
          </div>
          <motion.div
            key={stats.attendedToday}
            initial={{
              scale: 1.1
            }}
            animate={{
              scale: 1
            }}
            className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            
            <CheckCircleIcon className="w-5 h-5 text-success mb-2" />
            <p className="text-2xl font-bold text-gray-900">
              {stats.attendedToday}
            </p>
            <p className="text-xs text-gray-500">Attended</p>
          </motion.div>
          <motion.div
            key={stats.streak}
            initial={{
              scale: 1.1
            }}
            animate={{
              scale: 1
            }}
            className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            
            <TrendingUpIcon className="w-5 h-5 text-orange-500 mb-2" />
            <p className="text-2xl font-bold text-gray-900">{stats.streak}</p>
            <p className="text-xs text-gray-500">Day Streak</p>
          </motion.div>
        </div>

        {/* Mark Attendance CTA */}
        <motion.button
          whileHover={{
            scale: 1.02
          }}
          whileTap={{
            scale: 0.98
          }}
          onClick={() => navigate('/mark-attendance')}
          disabled={classes.length === 0}
          className="w-full bg-gradient-to-r from-primary to-primary/80 text-white font-semibold py-4 rounded-xl shadow-lg mb-6 flex items-center justify-center hover:shadow-xl transition-shadow disabled:opacity-50">
          
          <CheckCircleIcon className="w-6 h-6 mr-2" />
          Mark Attendance
        </motion.button>

        {/* Today's Classes */}
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Today's Classes
          </h2>

          {isLoading &&
          <div className="flex flex-col items-center justify-center py-10 text-gray-400">
              <LoaderIcon className="w-6 h-6 animate-spin mb-2" />
              <p className="text-sm">Loading classes...</p>
            </div>
          }

          {error && !isLoading &&
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700">
              {error}
            </div>
          }

          {!isLoading && !error && classes.length === 0 &&
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-700">
              No classes scheduled for today.
            </div>
          }

          <div className="space-y-3">
            {classes.map((classInfo, index) =>
            <motion.div
              key={classInfo.id}
              initial={{
                opacity: 0,
                y: 20
              }}
              animate={{
                opacity: 1,
                y: 0
              }}
              transition={{
                delay: index * 0.1
              }}>
              
                <ClassCard classInfo={classInfo} />
              </motion.div>
            )}
          </div>
        </div>
      </motion.div>
    </Layout>);

}