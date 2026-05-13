import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPinIcon, ShieldCheckIcon } from 'lucide-react';
import { LocationPermission } from '../context/LocationContext';
interface LocationPermissionModalProps {
  isOpen: boolean;
  onSelect: (permission: LocationPermission) => void;
}
export function LocationPermissionModal({
  isOpen,
  onSelect
}: LocationPermissionModalProps) {
  const options: {
    label: string;
    description: string;
    value: LocationPermission;
  }[] = [
  {
    label: 'Allow Always',
    description:
    'GeoAttend can always access your location, even in the background.',
    value: 'always'
  },
  {
    label: 'While Using the App',
    description:
    'GeoAttend can access your location only while the app is open.',
    value: 'while_using'
  },
  {
    label: 'Only This Time',
    description: 'GeoAttend can access your location for this session only.',
    value: 'once'
  }];

  return (
    <AnimatePresence>
      {isOpen &&
      <>
          {/* Backdrop */}
          <motion.div
          initial={{
            opacity: 0
          }}
          animate={{
            opacity: 1
          }}
          exit={{
            opacity: 0
          }}
          className="fixed inset-0 bg-black/50 z-50" />
        

          {/* Modal */}
          <motion.div
          initial={{
            opacity: 0,
            y: 100,
            scale: 0.95
          }}
          animate={{
            opacity: 1,
            y: 0,
            scale: 1
          }}
          exit={{
            opacity: 0,
            y: 100,
            scale: 0.95
          }}
          transition={{
            type: 'spring',
            damping: 25,
            stiffness: 300
          }}
          className="fixed inset-x-0 bottom-0 z-50 flex justify-center p-4">
          
            <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden">
              {/* Header */}
              <div className="p-6 pb-4 text-center">
                <div className="inline-flex items-center justify-center w-14 h-14 bg-primary/10 rounded-full mb-4">
                  <MapPinIcon className="w-7 h-7 text-primary" />
                </div>
                <h2 className="text-xl font-bold text-gray-900 mb-2">
                  Allow "GeoAttend" to access your location?
                </h2>
                <p className="text-sm text-gray-500 leading-relaxed">
                  Your location is used to verify you are physically present in
                  the classroom for attendance marking.
                </p>
              </div>

              {/* Trust badge */}
              <div className="mx-6 mb-4 flex items-center gap-2 bg-blue-50 border border-blue-100 rounded-lg px-3 py-2">
                <ShieldCheckIcon className="w-4 h-4 text-primary flex-shrink-0" />
                <p className="text-xs text-primary/80">
                  Your location data is only used during attendance verification
                  and is never shared.
                </p>
              </div>

              {/* Options */}
              <div className="border-t border-gray-100">
                {options.map((option, index) =>
              <button
                key={option.value}
                onClick={() => onSelect(option.value)}
                className={`w-full text-left px-6 py-4 hover:bg-gray-50 transition-colors ${index !== options.length - 1 ? 'border-b border-gray-100' : ''}`}>
                
                    <p className="font-semibold text-primary text-sm">
                      {option.label}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {option.description}
                    </p>
                  </button>
              )}

                {/* Deny */}
                <button
                onClick={() => onSelect('denied')}
                className="w-full text-center px-6 py-4 border-t border-gray-100 hover:bg-gray-50 transition-colors">
                
                  <p className="font-semibold text-red-500 text-sm">
                    Don't Allow
                  </p>
                </button>
              </div>
            </div>
          </motion.div>
        </>
      }
    </AnimatePresence>);

}