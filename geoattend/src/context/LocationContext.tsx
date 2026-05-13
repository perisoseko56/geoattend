import React, { useState, createContext, useContext } from 'react';
export type LocationPermission =
'not_asked' |
'always' |
'while_using' |
'once' |
'denied';
interface LocationContextType {
  permission: LocationPermission;
  locationEnabled: boolean;
  setPermission: (p: LocationPermission) => void;
  setLocationEnabled: (enabled: boolean) => void;
  hasPermission: boolean;
}
const LocationContext = createContext<LocationContextType | undefined>(
  undefined
);
export function LocationProvider({ children }: {children: ReactNode;}) {
  const [permission, setPermission] = useState<LocationPermission>('not_asked');
  const [locationEnabled, setLocationEnabled] = useState(false);
  const hasPermission =
  permission === 'always' ||
  permission === 'while_using' ||
  permission === 'once';
  return (
    <LocationContext.Provider
      value={{
        permission,
        locationEnabled,
        setPermission,
        setLocationEnabled,
        hasPermission
      }}>
      
      {children}
    </LocationContext.Provider>);

}
export function useLocation() {
  const context = useContext(LocationContext);
  if (context === undefined) {
    throw new Error('useLocation must be used within a LocationProvider');
  }
  return context;
}