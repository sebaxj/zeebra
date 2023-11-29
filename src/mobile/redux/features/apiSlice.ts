import AsyncStorage from '@react-native-async-storage/async-storage';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import Config from 'react-native-config';
import type { RootState } from '../store';
import { setJwt, logout } from './authenticationSlice';
import { setPhoneNumber } from './registrationSlice';

/**
 * Internal backend API
 */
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
    // users methods
    login: builder.mutation<void, { username: string; password: string }>({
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
    verifyPhoneNumber: builder.mutation<
      void,
      {
        phoneCountryCode: string;
        phoneNumber: string;
      }
    >({
      query: (body) => ({
        url: '/user/phone-verify',
        method: 'POST',
        body,
      }),
      async onQueryStarted(body, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;

          // set phone number and country code in the redux store
          dispatch(setPhoneNumber(body));
        } catch (err: unknown) {
          // TODO:: handle error
          console.log(err);
        }
      },
    }),
    submitPhoneCode: builder.mutation<
      void,
      {
        phoneCountryCode: string;
        phoneNumber: string;
        code: string;
      }
    >({
      query: (body) => ({
        url: '/user/phone-code',
        method: 'POST',
        body,
      }),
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
      async onQueryStarted(body, { dispatch, queryFulfilled }) {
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
    getAllUsers: builder.query<User[], void>({
      query: () => ({
        url: '/user/search/all',
        method: 'GET',
      }),
      transformResponse: (response: ApiResponse) => response.data,
    }),
    searchUsers: builder.query<ApiResponse, string>({
      query: (query) => ({
        url: `/user/search?q=${query}`,
        method: 'GET',
      }),
    }),
    getUser: builder.query<User, string>({
      query: (userId) => ({
        url: `/user/${userId}`,
        method: 'GET',
      }),
      transformResponse: (response: ApiResponse) => response.data,
    }),
    getFollowers: builder.query<ApiResponse, { id: string; userIds: string[] }>({
      query: (query) => ({
        url: `/user/${query.id}/followers`,
        method: 'POST',
        body: { userIds: query.userIds },
      }),
    }),
    getFollowing: builder.query<
      PopulatedFollowingUserRelationship[],
      { id: string; userIds: string[] }
    >({
      query: (query) => ({
        url: `/user/${query.id}/following`,
        method: 'POST',
        body: { userIds: query.userIds },
      }),
      transformResponse: (response: ApiResponse) => response.data,
    }),
    followUser: builder.mutation<void, string>({
      query: (userId) => ({
        url: `/user/follow/${userId}`,
        method: 'POST',
      }),
    }),
    unfollowUser: builder.mutation<void, string>({
      query: (userId) => ({
        url: `/user/unfollow/${userId}`,
        method: 'DELETE',
      }),
    }),
    updateUser: builder.mutation<
      FullUser,
      { username?: string; firstName?: string; lastName?: string; onesignalId?: string }
    >({
      query: (updates) => ({
        url: `/user/update`,
        method: 'PUT',
        body: updates,
      }),
      transformResponse: (response: ApiResponse) => response.data,
    }),
    updateUserPassword: builder.mutation<ApiResponse, { password: string; newPassword: string }>({
      query: (passwords) => ({
        url: `/user/update/password`,
        method: 'PUT',
        body: passwords,
      }),
    }),
    updateProfilePicture: builder.mutation<ApiResponse, string>({
      query: (uri) => {
        // construct the data form
        const data = new FormData();
        data.append('media', { uri, name: 'profilePicture.jpg', type: 'image/jpeg' });

        return {
          url: '/user/update/profile-picture',
          method: 'PUT',
          body: data,
          headers: {
            'Content-Type': 'multipart/form-data;',
          },
          formData: true,
        };
      },
    }),
    requestPasswordReset: builder.mutation<ApiResponse, string>({
      query: (username) => ({
        url: `/user/password-reset/request?user=${username}`,
        method: 'POST',
      }),
    }),
    resetPassword: builder.mutation<ApiResponse, { token: string; password: string }>({
      query: ({ token, password }) => ({
        url: `/user/password-reset/reset?token=${token}`,
        method: 'PUT',
        body: { password },
      }),
    }),

    // image methods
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
    searchPosts: builder.query<PopulatedPost[], string>({
      query: (query) => ({
        url: `/p/search?${query}`,
        method: 'GET',
      }),
      transformResponse: (response: ApiResponse) => response.data,
    }),
    likePost: builder.mutation<ApiResponse, string>({
      query: (postId) => ({
        url: `/p/${postId}/like`,
        method: 'POST',
      }),
    }),
    unlikePost: builder.mutation<ApiResponse, string>({
      query: (postId) => ({
        url: `/p/${postId}/unlike`,
        method: 'DELETE',
      }),
    }),
    savePost: builder.mutation<ApiResponse, string>({
      query: (postId) => ({
        url: `/p/${postId}/save`,
        method: 'POST',
      }),
    }),
    unsavePost: builder.mutation<ApiResponse, string>({
      query: (postId) => ({
        url: `/p/${postId}/unsave`,
        method: 'DELETE',
      }),
    }),
    getLikedPosts: builder.query<ApiResponse, void>({
      query: () => ({
        url: `/p/liked`,
        method: 'GET',
      }),
    }),
    getSavedPosts: builder.query<ApiResponse, void>({
      query: () => ({
        url: `/p/saved`,
        method: 'GET',
      }),
    }),
    deletePost: builder.mutation<ApiResponse, string>({
      query: (postId) => ({
        url: `/p/${postId}/delete`,
        method: 'DELETE',
      }),
    }),

    // event methods
    createEvent: builder.mutation<EventDomain, EventInvite>({
      query: (event) => ({
        url: '/events/create',
        method: 'POST',
        body: event,
      }),
      transformResponse: (response: ApiResponse) => response.data,
    }),
    updateEventResponse: builder.mutation<EventDomain, { id: string; response: string }>({
      query: ({ id, response }) => ({
        url: `/events/${id}/response`,
        method: 'PUT',
        body: { response },
      }),
      transformResponse: (response: ApiResponse) => response.data,
    }),
    getEvent: builder.query<EventDomain, string>({
      query: (id) => ({
        url: `/events/${id}`,
        method: 'GET',
      }),
      transformResponse: (response: ApiResponse) => response.data,
    }),
  }),
});

// Export hooks for usage in functional components, which are
// auto-generated based on the defined endpoints
export const {
  useLoginMutation,
  usePostImageMutation,
  useGetAllUsersQuery,
  useGetFollowingQuery,
  useUnfollowUserMutation,
  useFollowUserMutation,
  useGetUserQuery,
  useLazyGetUserQuery,
  useSearchPostsQuery,
  useLazySearchPostsQuery,
  useVerifyPhoneNumberMutation,
  useSubmitPhoneCodeMutation,
  useRegisterMutation,
  useUpdateUserMutation,
  useSearchUsersQuery,
  useCreateEventMutation,
  useGetEventQuery,
  useUpdateEventResponseMutation,
} = zeebraApi;
