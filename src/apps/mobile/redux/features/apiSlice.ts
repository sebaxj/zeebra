import AsyncStorage from '@react-native-async-storage/async-storage';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import Config from 'react-native-config';
import type { RootState } from '../store';
import { setJwt, logout } from './authenticationSlice';

// Define a service using a base URL and expected endpoints
export const zeebraApi = createApi({
  reducerPath: 'zeebraApi',
  baseQuery: fetchBaseQuery({
    baseUrl: Config.API_BASE_URL,
    prepareHeaders: (
      headers: Headers,
      { getState, endpoint }: { getState: () => unknown; endpoint: string },
    ) => {
      if (endpoint === 'login') return headers;
      const { jwtToken } = (getState() as RootState).authentication;
      if (jwtToken) {
        headers.set('Cookie', jwtToken);
      }
      return headers;
    },
  }),
  endpoints: (builder) => ({
    login: builder.mutation<ApiResponse, { username: string; password: string }>({
      query: (credentials) => ({
        url: '/user/login',
        method: 'POST',
        body: { ...credentials },
      }),
      async onQueryStarted(credentials, { dispatch, queryFulfilled }) {
        try {
          const { meta } = await queryFulfilled;
          if (!meta?.response) throw new Error('No JWT found');
          const jwt: string | null = meta?.response.headers.get('set-cookie');

          // set JWT in async storage and in redux store
          await AsyncStorage.setItem('jwt', jwt as string);
          dispatch(setJwt(jwt as string));
        } catch (err: unknown) {
          dispatch(logout());
        }
      },
    }),
  }),
});

// Export hooks for usage in functional components, which are
// auto-generated based on the defined endpoints
export const { useLoginMutation } = zeebraApi;
