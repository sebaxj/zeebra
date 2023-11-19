import { PayloadAction, createSlice } from '@reduxjs/toolkit';

// Define a type for the slice state
// [longitude, latitude]
export interface LocationState {
  latitude: number;
  longitude: number;
}

// Define the initial state using that type
const initialState: LocationState = {
  longitude: -122.419418,
  latitude: 37.774929,
};

/**
 * Utility function to get the bounding box of a location for GeoCoding
 * @param center [longitude, latitude]
 * @returns [[top left corner], [bottom right corner]]
 */
export function getBoundingBox(center: [number, number]): [[number, number], [number, number]] {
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

export const locationSlice = createSlice({
  name: 'location',
  initialState,
  reducers: {
    // Use the PayloadAction type to declare the contents of `action.payload`
    setUserLocation: (state, action: PayloadAction<LocationState>) => {
      // eslint-disable-next-line no-param-reassign
      state.latitude = action.payload.latitude;
      // eslint-disable-next-line no-param-reassign
      state.longitude = action.payload.longitude;
    },
  },
});

// export actions for each case reducer function
export const { setUserLocation } = locationSlice.actions;

// export reducer
export default locationSlice.reducer;
