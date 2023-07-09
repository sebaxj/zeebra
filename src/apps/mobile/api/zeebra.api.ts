import AsyncStorage from '@react-native-async-storage/async-storage';
import CookieManager from '@react-native-cookies/cookies';
import axios, { AxiosError, AxiosResponse } from 'axios';
import Config from 'react-native-config';

// export async function login(username: string, password: string): Promise<void> {
//   CookieManager.clearAll();
//   const response: AxiosResponse = await axios.post(
//     `${Config.API_BASE_URL}/user/login`,
//     { username, password },
//     {
//       headers: {
//         'Content-Type': 'application/json',
//       },
//     },
//   );
//
//   // store JWT in AsyncStorage
//   if (response.headers['set-cookie'] === undefined) throw new Error('No JWT found');
//   await AsyncStorage.setItem('jwt', response.headers['set-cookie'][0]);
// }

/**
 * Private function to post the image to the server
 * Location data must be specified in the formaat [longitude, latitude]
 * @param {string} uri of image
 * @param {[number, number]} location of image
 * @param {string} caption of image
 * @param {{item: string}} properties
 */
// export async function postImage(
//   uri: string,
//   location: [number, number],
//   caption: string,
//   name: string,
// ): Promise<{ data: any; error: any; meta: any }> {
//   // construct the data form
//   const data = new FormData();
//   data.append('media', { uri, name: 'post.jpg', type: 'image/jpeg' });
//   data.append('location', location[0]);
//   data.append('location', location[1]);
//   data.append('caption', caption);
//   data.append('name', name);
//
//   // clear all cookies
//   CookieManager.clearAll();
//
//   // get JWT
//   const jwt: string | null = await AsyncStorage.getItem('jwt');
//   if (jwt === null) throw new Error('No JWT found');
//
//   const response: AxiosResponse = await axios.post(`${Config.API_BASE_URL}/p/create`, data, {
//     headers: {
//       'Content-Type': 'multipart/form-data',
//       Cookie: jwt,
//     },
//   });
//
//   if (response.status !== 201) throw new Error('Post failed');
//   return response.data;
// }

export async function signup(payload: {
  username: string;
  password: string;
  firstName: string;
  lastName: string;
  phoneCountryCode: string;
  phoneNumber: string;
}): Promise<string> {
  CookieManager.clearAll();
  const response: AxiosResponse = await axios.post(
    `${Config.API_BASE_URL}/user/register`,
    payload,
    {
      headers: {
        'Content-Type': 'application/json',
      },
    },
  );

  // return JWT as the temporary token
  if (response.headers['set-cookie'] === undefined) throw new Error('No JWT found');
  return response.headers['set-cookie'][0];
}

export async function submitVerificationCode(code: string, tempToken: string): Promise<void> {
  CookieManager.clearAll();
  const response: AxiosResponse = await axios.post(
    `${Config.API_BASE_URL}/user/verify?code=${code}`,
    {},
    {
      headers: {
        Cookie: `${tempToken}`,
      },
    },
  );

  // store JWT in AsyncStorage
  if (response.headers['set-cookie'] === undefined) throw new Error('No JWT found');
  await AsyncStorage.setItem('jwt', response.headers['set-cookie'][0]);
}

export async function searchUsers(query: string): Promise<{ data: any; error: any; meta: any }> {
  CookieManager.clearAll();

  // get JWT
  const jwt: string | null = await AsyncStorage.getItem('jwt');
  if (jwt === null) throw new Error('No JWT found');

  // submit GET request
  const response: AxiosResponse = await axios.get(`${Config.API_BASE_URL}/user/search?q=${query}`, {
    headers: { Cookie: jwt },
  });
  return response.data;
}

export async function getFollowers(
  id: string,
  userIds: string[] = [],
): Promise<{ data: any; error: any; meta: any }> {
  CookieManager.clearAll();

  // get JWT
  const jwt: string | null = await AsyncStorage.getItem('jwt');
  if (jwt === null) throw new Error('No JWT found');

  // submit POST request
  const response: AxiosResponse = await axios.post(
    `${Config.API_BASE_URL}/user/${id}/followers`,
    { userIds },
    {
      headers: { Cookie: jwt },
    },
  );
  return response.data;
}

export async function getFollowing(
  id: string,
  userIds: string[] = [],
): Promise<{ data: any; error: any; meta: any }> {
  CookieManager.clearAll();

  // get JWT
  const jwt: string | null = await AsyncStorage.getItem('jwt');
  if (jwt === null) throw new Error('No JWT found');

  // submit POST request
  const response: AxiosResponse = await axios.post(
    `${Config.API_BASE_URL}/user/${id}/following`,
    { userIds },
    {
      headers: { Cookie: jwt },
    },
  );
  return response.data;
}

export async function searchPosts(query: string): Promise<{ data: any; error: any; meta: any }> {
  CookieManager.clearAll();

  // get JWT
  const jwt: string | null = await AsyncStorage.getItem('jwt');
  if (jwt === null) throw new Error('No JWT found');

  // submit GET request
  const response: AxiosResponse = await axios.get(`${Config.API_BASE_URL}/p/search?${query}`, {
    headers: { Cookie: jwt },
  });
  return response.data;
}

export async function followUser(
  followUsername: string,
): Promise<{ data: any; error: any; meta: any }> {
  CookieManager.clearAll();

  // get JWT
  const jwt: string | null = await AsyncStorage.getItem('jwt');
  if (jwt === null) throw new Error('No JWT found');

  // submit POST request
  const response: AxiosResponse = await axios.post(
    `${Config.API_BASE_URL}/user/follow/${followUsername}`,
    {},
    {
      headers: { Cookie: jwt },
    },
  );
  return response.data;
}

export async function unfollowUser(
  unfollowUsername: string,
): Promise<{ data: any; error: any; meta: any }> {
  CookieManager.clearAll();

  // get JWT
  const jwt: string | null = await AsyncStorage.getItem('jwt');
  if (jwt === null) throw new Error('No JWT found');

  // submit POST request
  const response: AxiosResponse = await axios.post(
    `${Config.API_BASE_URL}/user/unfollow/${unfollowUsername}`,
    {},
    {
      headers: { Cookie: jwt },
    },
  );
  return response.data;
}

export async function likePost(id: string): Promise<{ data: any; error: any; meta: any }> {
  CookieManager.clearAll();

  // get JWT
  const jwt: string | null = await AsyncStorage.getItem('jwt');
  if (jwt === null) throw new Error('No JWT found');

  // submit POST request
  const response: AxiosResponse = await axios.post(
    `${Config.API_BASE_URL}/p/${id}/like`,
    {},
    {
      headers: { Cookie: jwt },
    },
  );
  return response.data;
}

export async function unlikePost(id: string): Promise<{ data: any; error: any; meta: any }> {
  CookieManager.clearAll();

  // get JWT
  const jwt: string | null = await AsyncStorage.getItem('jwt');
  if (jwt === null) throw new Error('No JWT found');

  // submit POST request
  const response: AxiosResponse = await axios.delete(`${Config.API_BASE_URL}/p/${id}/unlike`, {
    headers: { Cookie: jwt },
  });
  return response.data;
}

export async function savePost(id: string): Promise<ApiResponse> {
  CookieManager.clearAll();

  // get JWT
  const jwt: string | null = await AsyncStorage.getItem('jwt');
  if (jwt === null) throw new Error('No JWT found');

  // submit POST request
  const response: AxiosResponse = await axios.post(
    `${Config.API_BASE_URL}/p/${id}/save`,
    {},
    {
      headers: { Cookie: jwt },
    },
  );
  return response.data;
}

export async function unsavePost(id: string): Promise<ApiResponse> {
  CookieManager.clearAll();

  // get JWT
  const jwt: string | null = await AsyncStorage.getItem('jwt');
  if (jwt === null) throw new Error('No JWT found');

  // submit POST request
  const response: AxiosResponse = await axios.delete(`${Config.API_BASE_URL}/p/${id}/unsave`, {
    headers: { Cookie: jwt },
  });
  return response.data;
}

export async function getLikedPosts(): Promise<ApiResponse> {
  CookieManager.clearAll();

  // get JWT
  const jwt: string | null = await AsyncStorage.getItem('jwt');
  if (jwt === null) throw new Error('No JWT found');

  // submit GET request
  const response: AxiosResponse = await axios.get(`${Config.API_BASE_URL}/p/liked`, {
    headers: { Cookie: `${jwt}` },
  });
  return response.data;
}

export async function getSavedPosts(): Promise<ApiResponse> {
  CookieManager.clearAll();

  // get JWT
  const jwt: string | null = await AsyncStorage.getItem('jwt');
  if (jwt === null) throw new Error('No JWT found');

  // submit GET request
  const response: AxiosResponse = await axios.get(`${Config.API_BASE_URL}/p/saved`, {
    headers: { Cookie: `${jwt}` },
  });
  return response.data;
}

export async function getUser(id: string): Promise<ApiResponse> {
  CookieManager.clearAll();

  // get JWT
  const jwt: string | null = await AsyncStorage.getItem('jwt');
  if (jwt === null) throw new Error('No JWT found');

  // submit GET request
  const response: AxiosResponse = await axios.get(`${Config.API_BASE_URL}/user/${id}`, {
    headers: { Cookie: `${jwt}` },
  });
  return response.data;
}

export async function updateUser(
  id: string,
  updates:
    | { username: string; firstName: string; lastName: string; private: boolean }
    | { onesignalId: string },
): Promise<ApiResponse> {
  CookieManager.clearAll();

  // get JWT
  const jwt: string | null = await AsyncStorage.getItem('jwt');
  if (jwt === null) throw new Error('No JWT found');

  // submit POST request
  const response: AxiosResponse = await axios.put(`${Config.API_BASE_URL}/user/${id}`, updates, {
    headers: { Cookie: jwt },
  });

  // store JWT in AsyncStorage
  if (response.headers['set-cookie'] === undefined) throw new Error('No JWT found');
  await AsyncStorage.setItem('jwt', response.headers['set-cookie'][0]);
  return response.data;
}

export async function updateUserPassword(
  id: string,
  updates: { password: string; newPassword: string },
): Promise<ApiResponse> {
  CookieManager.clearAll();

  // get JWT
  const jwt: string | null = await AsyncStorage.getItem('jwt');
  if (jwt === null) throw new Error('No JWT found');

  // submit POST request
  const response: AxiosResponse = await axios.put(
    `${Config.API_BASE_URL}/user/${id}/password`,
    updates,
    {
      headers: { Cookie: jwt },
    },
  );

  return response.data;
}

/**
 * Function to update profile picture
 * @param {string} uri of image
 * @returns {ApiResponse}
 */
export async function updateProfilePicture(uri: string, username: string): Promise<ApiResponse> {
  // construct the data form
  const data = new FormData();
  data.append('profilePicture', { uri, name: 'profilePicture.jpg', type: 'image/jpeg' });

  // clear all cookies
  CookieManager.clearAll();

  // get JWT
  const jwt: string | null = await AsyncStorage.getItem('jwt');
  if (jwt === null) throw new Error('No JWT found');

  const response: AxiosResponse = await axios.put(
    `${Config.API_BASE_URL}/user/${username}/profile-picture`,
    data,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
        Cookie: jwt,
      },
    },
  );

  if (response.status !== 200) throw new Error('Post failed');
  return response.data;
}

/**
 * Function to request a password reset
 * @param {string} username
 * @returns {ApiResponse}
 */
export async function requestPasswordReset(username: string): Promise<ApiResponse> {
  CookieManager.clearAll();

  // submit POST request
  const response: AxiosResponse = await axios.post(
    `${Config.API_BASE_URL}/user/password-reset/request`,
    { username },
  );

  return response.data;
}

/**
 * Function to reset password
 * @param {string} code
 * @param {string} password
 * @returns {ApiResponse}
 */
export async function resetPassword(code: string, password: string): Promise<ApiResponse> {
  CookieManager.clearAll();

  // submit POST request
  const response: AxiosResponse = await axios.put(
    `${Config.API_BASE_URL}/user/password-reset/reset?${code}`,
    { password },
  );

  return response.data;
}

/**
 * Function to invite users to current location
 * @param {EventInvite} event
 * @returns {ApiResponse}
 */
export async function createEvent(event: EventInvite): Promise<ApiResponse> {
  CookieManager.clearAll();

  // get JWT
  const jwt: string | null = await AsyncStorage.getItem('jwt');
  if (jwt === null) throw new Error('No JWT found');

  // submit POST request
  const response: AxiosResponse = await axios.post(
    `${Config.API_BASE_URL}/event/create`,
    { ...event },
    {
      headers: {
        Cookie: jwt,
      },
    },
  );

  return response.data;
}

/**
 * Function to update a response to an event
 * @param {string} eventId
 * @param {string} newResponse
 * @returns {ApiResponse}
 */
export async function updateEventResponse(
  eventId: string,
  newResponse: string,
): Promise<ApiResponse> {
  CookieManager.clearAll();

  // get JWT
  const jwt: string | null = await AsyncStorage.getItem('jwt');
  if (jwt === null) throw new Error('No JWT found');

  // submit POST request
  const response: AxiosResponse = await axios.post(
    `${Config.API_BASE_URL}/event/${eventId}/response`,
    { response: newResponse },
    {
      headers: {
        Cookie: jwt,
      },
    },
  );

  return response.data;
}

/**
 * Function to get an event
 * @param {string} eventId
 * @returns {ApiResponse}
 */
export async function getEvent(eventId: string): Promise<ApiResponse> {
  CookieManager.clearAll();

  // get JWT
  const jwt: string | null = await AsyncStorage.getItem('jwt');
  if (jwt === null) throw new Error('No JWT found');

  // submit GET request
  const response: AxiosResponse = await axios.get(`${Config.API_BASE_URL}/event/${eventId}`, {
    headers: {
      Cookie: jwt,
    },
  });

  return response.data;
}

/**
 * Function to delete a post
 * @param {string} postId
 * @returns {ApiResponse}
 */
export async function deletePost(postId: string): Promise<ApiResponse> {
  CookieManager.clearAll();

  // get JWT
  const jwt: string | null = await AsyncStorage.getItem('jwt');
  if (jwt === null) throw new Error('No JWT found');

  // submit DELETE request
  const response: AxiosResponse = await axios.delete(`${Config.API_BASE_URL}/p/${postId}/delete`, {
    headers: { Cookie: `${jwt}` },
  });

  return response.data;
}

/**
 * Function to get all users
 * @returns {ApiResponse}
 */
export async function getAllUsers(): Promise<ApiResponse> {
  CookieManager.clearAll();

  // get JWT
  const jwt: string | null = await AsyncStorage.getItem('jwt');
  if (jwt === null) throw new Error('No JWT found');

  // submit GET request
  const response: AxiosResponse = await axios.get(`${Config.API_BASE_URL}/user/search/all`, {
    headers: { Cookie: `${jwt}` },
  });

  return response.data;
}
