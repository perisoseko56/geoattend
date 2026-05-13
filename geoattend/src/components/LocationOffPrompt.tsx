import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPinOffIcon, SettingsIcon, LoaderIcon } from 'lucide-react';
interface LocationOffPromptProps {
  isOpen: boolean;
  onEnabled: () => void;
  onDismiss: () => void;
}
export function LocationOffPrompt({
  isOpen,
  onEnabled,
  onDismiss
}: LocationOffPromptProps) {
  const [isEnabling, setIsEnabling] = useState(false);
  const handleEnable = () => {
    setIsEnabling(true);
    // Simulate turning on location services
    setTimeout(() => {
      setIsEnabling(false);
      onEnabled();
    }, 1500);
  };
  return (
    <AnimatePresence>
      {isOpen &&
      <>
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
          
            <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden p-6">
              {/* Icon */}
              <div className="flex justify-center mb-4">
                <div className="w-16 h-16 bg-orange-50 rounded-full flex items-center justify-center">
                  <MapPinOffIcon className="w-8 h-8 text-orange-500" />
                </div>
              </div>

              {/* Content */}
              <h2 className="text-xl font-bold text-gray-900 text-center mb-2">
                Location Services Off
              </h2>
              <p className="text-sm text-gray-500 text-center mb-6 leading-relaxed">
                GeoAttend needs your location to verify you're in the classroom.
                Please turn on location services to mark your attendance.
              </p>

              {/* Visual hint */}
              <div className="bg-gray-50 rounded-xl p-4 mb-6 flex items-center gap-3">
                <SettingsIcon className="w-5 h-5 text-gray-400 flex-shrink-0" />
                <div>
                  <p className="text-xs font-medium text-gray-700">
                    How to enable:
                  </p>
                  <p className="text-xs text-gray-500">
                    Settings → Privacy → Location Services → On
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-3">
                <button
                onClick={handleEnable}
                disabled={isEnabling}
                className="w-full bg-primary hover:bg-primary/90 text-white font-semibold py-3.5 rounded-xl transition-colors flex items-center justify-center disabled:opacity-70">
                
                  {isEnabling ?
                <>
                      <LoaderIcon className="w-5 h-5 mr-2 animate-spin" />
                      Enabling Location...
                    </> :

                'Turn On Location'
                }
                </button>
                <button
                onClick={onDismiss}
                className="w-full text-gray-500 hover:text-gray-700 font-medium py-3 rounded-xl transition-colors text-sm">
                
                  Not Now
                </button>
              </div>
            </div>
          </motion.div>
        </>
      }
    </AnimatePresence>);

}