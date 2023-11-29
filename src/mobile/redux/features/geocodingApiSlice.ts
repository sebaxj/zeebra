import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { RootState } from '../store';
import { getBoundingBox } from './locationSlice';

/**
 * Geocoding API
 */
export const geocodingApi = createApi({
  reducerPath: 'geocodingApi',
  baseQuery: fetchBaseQuery({
    baseUrl: 'https://nominatim.openstreetmap.org',
  }),
  endpoints: (builder) => ({
    getFeaturesFromCoords: builder.query<Feature[], { longitude: number; latitude: number }>({
      query: ({ longitude, latitude }) => ({
        url: `/reverse?lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(
          longitude,
        )}&format=geojson&limit=8&namedetails=1&addressdetails=1`,
        method: 'GET',
      }),
      transformResponse: (response: FeatureCollection) => {
        return response.features;
      },
    }),
    getFeaturesFromAddress: builder.query<Feature[], string>({
      queryFn: async (arg, api, extraOptions, baseQuery) => {
        // get the location of the user and the bounding box
        const { longitude, latitude } = (api.getState() as RootState).location;
        const boundingBox = getBoundingBox([longitude, latitude]);

        // perform query
        const { data } = await baseQuery({
          // eslint-disable-next-line max-len
          url: `/search?q=${arg}&format=geojson&limit=8&namedetails=1&addressdetails=1&viewbox=${encodeURIComponent(
            boundingBox[0][0],
          )},${encodeURIComponent(boundingBox[0][1])},${encodeURIComponent(
            boundingBox[1][0],
          )},${encodeURIComponent(boundingBox[1][1])}&bounded=0`,
          method: 'GET',
        });
        return { data: (data as FeatureCollection).features };
      },
    }),
  }),
});

// Export hooks for usage in functional components, which are
// auto-generated based on the defined endpoints
export const { useGetFeaturesFromCoordsQuery, useLazyGetFeaturesFromAddressQuery } = geocodingApi;
