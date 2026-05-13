import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { LocationPermissionModal } from '../components/LocationPermissionModal';
import { LocationOffPrompt } from '../components/LocationOffPrompt';
import { useLocation, LocationPermission } from '../context/LocationContext';
import { useAttendance } from '../context/AttendanceContext';
import { api } from '../lib/api';
import {
  Class,
  mapApiClass,
  simulatedLocations,
  SimulatedLocation } from
'../data/mockData';
import {
  MapPinIcon,
  CheckCircleIcon,
  LoaderIcon,
  ArrowLeftIcon,
  XCircleIcon,
  AlertTriangleIcon } from
'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
type GPSStatus = 'idle' | 'checking' | 'success' | 'failed';
type FlowStep = 'permission' | 'location_off' | 'denied' | 'ready';
export function MarkAttendance() {
  const navigate = useNavigate();
  const {
    permission,
    setPermission,
    locationEnabled,
    setLocationEnabled,
    hasPermission
  } = useLocation();
  const { markAttendance, hasMarkedToday } = useAttendance();
  const [currentClass, setCurrentClass] = useState<Class | null>(null);
  const [loadingClass, setLoadingClass] = useState(true);
  const [selectedSimLocation, setSelectedSimLocation] =
  useState<SimulatedLocation>(simulatedLocations[0]);
  const [coords, setCoords] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<GPSStatus>('idle');
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [isMarking, setIsMarking] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [markError, setMarkError] = useState<string | null>(null);
  const [resultDistance, setResultDistance] = useState<number | null>(null);
  const flowStep: FlowStep = (() => {
    if (permission === 'not_asked') return 'permission';
    if (permission === 'denied') return 'denied';
    if (hasPermission && !locationEnabled) return 'location_off';
    return 'ready';
  })();
  // Fetch the ongoing/upcoming class from the API
  useEffect(() => {
    setLoadingClass(true);
    api.
    getTodayClasses().
    then((data) => {
      const classes = (data.classes || []).map(mapApiClass) as Class[];
      const ongoing = classes.find((c) => c.status === 'ongoing');
      const upcoming = classes.find((c) => c.status === 'upcoming');
      setCurrentClass(ongoing || upcoming || classes[0] || null);
    }).
    catch(() => setCurrentClass(null)).
    finally(() => setLoadingClass(false));
  }, []);
  const alreadyMarked = currentClass ? hasMarkedToday(currentClass.id) : false;
  // Acquire GPS once permission/location are sorted
  useEffect(() => {
    if (flowStep !== 'ready' || !currentClass) return;
    setGpsStatus('checking');
    setGpsError(null);
    setMarkError(null);
    // Option A: simulator override
    if (selectedSimLocation.id !== 'real') {
      const t = setTimeout(() => {
        setCoords(selectedSimLocation.coords);
        setGpsStatus('success');
      }, 1500);
      return () => clearTimeout(t);
    }
    // Option B: real browser GPS
    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by this browser.');
      setGpsStatus('failed');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude
        });
        setGpsStatus('success');
      },
      (err) => {
        setGpsError('Could not get your location: ' + err.message);
        setGpsStatus('failed');
      },
      {
        enableHighAccuracy: true,
        timeout: 10000
      }
    );
  }, [flowStep, selectedSimLocation, currentClass]);
  const handlePermissionSelect = (selected: LocationPermission) => {
    setPermission(selected);
    if (selected !== 'denied') {
      setLocationEnabled(false);
    }
  };
  const handleMarkAttendance = async () => {
    if (!currentClass || !coords) return;
    setIsMarking(true);
    setMarkError(null);
    const result = await markAttendance(
      currentClass.id,
      coords.latitude,
      coords.longitude
    );
    setIsMarking(false);
    if (result.success) {
      setResultDistance(result.distance ?? null);
      setIsSuccess(true);
      setTimeout(() => navigate('/dashboard'), 2500);
    } else {
      // Show user-friendly error
      if (result.allowedRadius !== undefined && result.distance !== undefined) {
        setMarkError(
          `You are ${result.distance}m from the classroom. You must be within ${result.allowedRadius}m to mark attendance.`
        );
      } else {
        setMarkError(result.error || 'Failed to mark attendance.');
      }
    }
  };
  if (loadingClass) {
    return (
      <Layout>
        <div className="p-6 flex flex-col items-center justify-center min-h-[60vh]">
          <LoaderIcon className="w-8 h-8 animate-spin text-primary mb-3" />
          <p className="text-sm text-gray-500">Loading class info...</p>
        </div>
      </Layout>);

  }
  if (!currentClass) {
    return (
      <Layout>
        <div className="p-6 flex flex-col items-center justify-center min-h-[60vh]">
          <p className="text-gray-500">
            No classes available to mark attendance.
          </p>
          <button
            onClick={() => navigate('/dashboard')}
            className="mt-4 text-primary font-medium">
            
            Go back
          </button>
        </div>
      </Layout>);

  }
  return (
    <Layout showNav={false}>
      <LocationPermissionModal
        isOpen={flowStep === 'permission'}
        onSelect={handlePermissionSelect} />
      
      <LocationOffPrompt
        isOpen={flowStep === 'location_off'}
        onEnabled={() => setLocationEnabled(true)}
        onDismiss={() => navigate(-1)} />
      

      {/* Header */}
      <div className="bg-primary text-white p-6 pb-12 rounded-b-[2rem] relative">
        <button
          onClick={() => navigate(-1)}
          className="absolute top-6 left-6 p-2 bg-white/10 rounded-full hover:bg-white/20 transition">
          
          <ArrowLeftIcon className="w-5 h-5" />
        </button>
        <div className="text-center mt-12">
          <h1 className="text-2xl font-bold mb-2">Mark Attendance</h1>
          <p className="text-blue-100 opacity-90">{currentClass.name}</p>
        </div>
      </div>

      <div className="px-6 -mt-8 relative z-10 pb-10">
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-4">
          {/* Denied State */}
          {flowStep === 'denied' &&
          <div className="flex flex-col items-center text-center py-8">
              <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-4">
                <MapPinIcon className="w-8 h-8 text-red-400" />
              </div>
              <h2 className="text-lg font-bold text-gray-900 mb-2">
                Location Access Required
              </h2>
              <p className="text-sm text-gray-500 mb-6 leading-relaxed">
                You need to allow location access to mark attendance.
              </p>
              <button
              onClick={() => setPermission('not_asked')}
              className="w-full bg-primary hover:bg-primary/90 text-white font-semibold py-3 rounded-xl transition-colors">
              
                Try Again
              </button>
            </div>
          }

          {flowStep === 'ready' &&
          <>
              <div className="mb-6">
                <p className="text-sm text-gray-500 mb-1">Current Class</p>
                <h2 className="text-xl font-bold text-gray-900">
                  {currentClass.name}
                </h2>
                <p className="text-gray-600">{currentClass.room}</p>
                <p className="text-sm text-gray-500 mt-2">
                  {currentClass.time}
                </p>
                <div className="mt-3 inline-flex items-center gap-1.5 bg-primary/5 px-2.5 py-1 rounded-full text-xs text-primary font-medium">
                  <MapPinIcon className="w-3 h-3" />
                  Required: within {currentClass.radiusMeters}m of classroom
                </div>
              </div>

              {/* Location source picker */}
              <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-xl">
                <div className="flex items-start gap-2 mb-3">
                  <AlertTriangleIcon className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-amber-900">
                      Location Source
                    </p>
                    <p className="text-xs text-amber-700 mt-0.5">
                      Use real GPS in production, or pick a simulated location
                      for testing.
                    </p>
                  </div>
                </div>
                <select
                value={selectedSimLocation.id}
                onChange={(e) => {
                  const loc = simulatedLocations.find(
                    (l) => l.id === e.target.value
                  );
                  if (loc) setSelectedSimLocation(loc);
                }}
                className="w-full bg-white border border-amber-300 text-gray-800 py-2 px-3 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400">
                
                  {simulatedLocations.map((loc) =>
                <option key={loc.id} value={loc.id}>
                      {loc.label}
                    </option>
                )}
                </select>
              </div>

              {/* GPS check visualization */}
              <div className="border-t border-gray-100 pt-6">
                <h3 className="text-sm font-semibold text-gray-700 mb-4">
                  Location Verification
                </h3>

                <div className="relative flex justify-center items-center h-52 bg-slate-50 rounded-xl overflow-hidden border border-gray-100 mb-4">
                  <div
                  className="absolute inset-0 opacity-20"
                  style={{
                    backgroundImage:
                    'radial-gradient(#1e3a5f 1px, transparent 1px)',
                    backgroundSize: '20px 20px'
                  }} />
                

                  <motion.div
                  animate={{
                    scale: gpsStatus === 'checking' ? [1, 1.15, 1] : 1,
                    opacity:
                    gpsStatus === 'checking' ? [0.4, 0.7, 0.4] : 0.25
                  }}
                  transition={{
                    repeat: gpsStatus === 'checking' ? Infinity : 0,
                    duration: 1.8
                  }}
                  className={`absolute w-36 h-36 rounded-full border-2 ${gpsStatus === 'success' ? 'border-success bg-success/10' : gpsStatus === 'failed' ? 'border-red-400 bg-red-50' : 'border-primary bg-primary/10'}`} />
                

                  <motion.div
                  initial={{
                    y: -20,
                    opacity: 0
                  }}
                  animate={{
                    y: 0,
                    opacity: 1
                  }}
                  className="relative z-10">
                  
                    {gpsStatus === 'checking' &&
                  <div className="flex flex-col items-center">
                        <MapPinIcon className="w-8 h-8 text-primary animate-bounce" />
                        <span className="mt-2 text-xs font-medium text-primary bg-white px-2 py-1 rounded-full shadow-sm">
                          Getting your location...
                        </span>
                      </div>
                  }
                    {gpsStatus === 'success' &&
                  <div className="flex flex-col items-center">
                        <div className="bg-success text-white rounded-full p-2 shadow-md">
                          <CheckCircleIcon className="w-6 h-6" />
                        </div>
                        <span className="mt-2 text-xs font-medium text-success bg-white px-2 py-1 rounded-full shadow-sm">
                          ✓ Location acquired
                        </span>
                      </div>
                  }
                    {gpsStatus === 'failed' &&
                  <div className="flex flex-col items-center">
                        <div className="bg-red-500 text-white rounded-full p-2 shadow-md">
                          <XCircleIcon className="w-6 h-6" />
                        </div>
                        <span className="mt-2 text-xs font-medium text-red-600 bg-white px-2 py-1 rounded-full shadow-sm">
                          ✗ GPS failed
                        </span>
                      </div>
                  }
                  </motion.div>
                </div>

                {gpsError &&
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                    {gpsError}
                  </div>
              }

                {alreadyMarked && !isSuccess &&
              <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-800">
                    ✓ You've already marked attendance for this class today.
                  </div>
              }

                <AnimatePresence>
                  {markError &&
                <motion.div
                  initial={{
                    opacity: 0,
                    y: -10
                  }}
                  animate={{
                    opacity: 1,
                    y: 0
                  }}
                  exit={{
                    opacity: 0
                  }}
                  className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                  
                      {markError}
                    </motion.div>
                }
                </AnimatePresence>

                <AnimatePresence mode="wait">
                  {!isSuccess ?
                <motion.button
                  key="mark-btn"
                  initial={{
                    opacity: 0
                  }}
                  animate={{
                    opacity: 1
                  }}
                  exit={{
                    opacity: 0
                  }}
                  disabled={
                  gpsStatus !== 'success' || isMarking || alreadyMarked
                  }
                  onClick={handleMarkAttendance}
                  className={`w-full py-4 rounded-xl font-semibold text-lg flex items-center justify-center transition-all ${gpsStatus === 'success' && !alreadyMarked ? 'bg-primary hover:bg-primary/90 text-white shadow-md' : 'bg-gray-100 text-gray-400 cursor-not-allowed'}`}>
                  
                      {isMarking ?
                  <>
                          <LoaderIcon className="w-6 h-6 mr-2 animate-spin" />
                          Verifying with server...
                        </> :

                  'Confirm Attendance'
                  }
                    </motion.button> :

                <motion.div
                  key="success-msg"
                  initial={{
                    opacity: 0,
                    scale: 0.9
                  }}
                  animate={{
                    opacity: 1,
                    scale: 1
                  }}
                  className="bg-green-50 border border-green-200 rounded-xl p-5 flex flex-col items-center justify-center text-center">
                  
                      <motion.div
                    initial={{
                      scale: 0
                    }}
                    animate={{
                      scale: 1
                    }}
                    transition={{
                      type: 'spring',
                      stiffness: 200
                    }}>
                    
                        <CheckCircleIcon className="w-14 h-14 text-success mb-2" />
                      </motion.div>
                      <h3 className="text-lg font-bold text-green-800">
                        Attendance Marked!
                      </h3>
                      {resultDistance !== null &&
                  <p className="text-sm text-green-600 mt-1">
                          Verified at {resultDistance.toFixed(2)}m from
                          classroom
                        </p>
                  }
                      <p className="text-xs text-green-500 mt-2">
                        Updating your stats...
                      </p>
                    </motion.div>
                }
                </AnimatePresence>
              </div>
            </>
          }

          {(flowStep === 'permission' || flowStep === 'location_off') &&
          <div className="flex flex-col items-center justify-center py-12 text-center">
              <MapPinIcon className="w-10 h-10 text-gray-300 mb-3" />
              <p className="text-sm text-gray-400">
                Waiting for location access...
              </p>
            </div>
          }
        </div>
      </div>
    </Layout>);

}