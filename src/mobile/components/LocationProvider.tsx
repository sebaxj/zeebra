import React from 'react';

function getBoundingBox(center: [number, number]): [number, number][] {
  const earthRadius = 3963.2; // in miles
  const distance = 50; // in miles
  const latRadian = center[1] * (Math.PI / 180);

  // Calculate the north and south boundaries
  const latDelta = distance / earthRadius;
  const northLat = center[1] + latDelta * (180 / Math.PI);
  const southLat = center[1] - latDelta * (180 / Math.PI);

  // Calculate the east and west boundaries
  const lonDeltaNorth = distance / (earthRadius * Math.cos(latRadian));
  const eastLon = center[0] + lonDeltaNorth * (180 / Math.PI);
  const westLon = center[0] - lonDeltaNorth * (180 / Math.PI);

  return [
    [westLon, northLat], // top left corner
    [eastLon, southLat], // bottom right corner
  ];
}

interface LocationProviderData {
  userLocation: [number, number];
  setUserLocation: (location: [number, number]) => void;
  getBoundingBox: (center: [number, number]) => [number, number][];
}

const LocationContext = React.createContext<LocationProviderData>({} as LocationProviderData);

function LocationProvider({ children }: { children: React.ReactNode }): JSX.Element {
  /*
   * UserLocation is the location of the user in the form:
   * [longitude, latitude]
   */
  const [userLocation, setUserLocation] = React.useState<[number, number]>([
    -122.419418, 37.774929,
  ]);

  const value = React.useMemo(
    () => ({
      userLocation,
      setUserLocation,
      getBoundingBox,
    }),
    [userLocation],
  );

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

function useLocation(): LocationProviderData {
  const context = React.useContext(LocationContext);

  if (!context) {
    throw new Error('useAuth must be used within an LocationProvider');
  }

  return context;
}

export { LocationContext, LocationProvider, useLocation };
