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
        body: credentials,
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
    postImage: builder.mutation<
      ApiResponse,
      { uri: string; location: [number, number]; caption: string; name: string }
    >({
      query: (newPost) => {
        // construct the data form
        const data = new FormData();
        data.append('media', { uri: newPost.uri, name: 'post.jpg', type: 'image/jpeg' });
        data.append('location', newPost.location[0]);
        data.append('location', newPost.location[1]);
        data.append('caption', newPost.caption);
        data.append('name', newPost.name);

        return {
          url: '/p/create',
          method: 'POST',
          body: data,
          headers: {
            'Content-Type': 'multipart/form-data;',
          },
          formData: true,
        };
      },
    }),
    register: builder.mutation<
      ApiResponse,
      {
        username: string;
        password: string;
        firstName: string;
        lastName: string;
        phoneCountryCode: string;
        phoneNumber: string;
      }
    >({
      query: (body) => ({
        url: '/user/register',
        method: 'POST',
        body,
      }),
    }),
  }),
});

// Export hooks for usage in functional components, which are
// auto-generated based on the defined endpoints
export const { useLoginMutation, usePostImageMutation } = zeebraApi;
