import AsyncStorage from '@react-native-async-storage/async-storage';
import CookieManager from '@react-native-cookies/cookies';
import axios, { AxiosError, AxiosResponse } from 'axios';
import Config from 'react-native-config';

async function getCsrfToken(): Promise<{ token: string; cookie: string }> {
  try {
    const response: AxiosResponse = await axios.get(`${Config.API_BASE_URL}/csrf-token`);
    if (response.headers['set-cookie'] === undefined) throw new Error('No CSRF Token found');
    return { token: response.data.data, cookie: response.headers['set-cookie'][0] };
  } catch (error: unknown) {
    console.log(error);
    return { token: '', cookie: '' };
  }
}

export async function login(username: string, password: string): Promise<void> {
  try {
    CookieManager.clearAll();
    const csrfToken: { token: string; cookie: string } = await getCsrfToken();
    const response: AxiosResponse = await axios.post(
      `${Config.API_BASE_URL}/user/login`,
      { username, password },
      {
        withCredentials: false,
        headers: {
          'Content-Type': 'application/json',
          Cookie: csrfToken.cookie,
          'CSRF-Token': csrfToken.token,
        },
      },
    );

    // store JWT in AsyncStorage
    if (response.headers['set-cookie'] === undefined) throw new Error('No JWT found');
    await AsyncStorage.setItem('jwt', response.headers['set-cookie'][0]);
  } catch (error: unknown) {
    console.log((error as AxiosError).request);
    throw new Error('Login failed');
  }
}

/**
 * Private function to post the image to the server
 * Location data must be specified in the formaat [longitude, latitude]
 * @param {string} uri of image
 * @param {[number, number]} location of image
 * @param {string} caption of image
 * @param {{item: string}} properties
 */
export async function postImage(
  uri: string,
  location: [number, number],
  caption: string,
  name: string,
): Promise<{ data: any; error: any; meta: any }> {
  // construct the data form
  const data = new FormData();
  data.append('media', { uri, name: 'post.jpg', type: 'image/jpeg' });
  data.append('location', location[0]);
  data.append('location', location[1]);
  data.append('caption', caption);
  data.append('name', name);

  try {
    // clear all cookies
    CookieManager.clearAll();

    // get JWT
    const jwt: string | null = await AsyncStorage.getItem('jwt');
    if (jwt === null) throw new Error('No JWT found');

    // jwt CSRF-Token
    const csrfToken: { token: string; cookie: string } = await getCsrfToken();
    const response: AxiosResponse = await axios.post(`${Config.API_BASE_URL}/p/create`, data, {
      headers: {
        'Content-Type': 'multipart/form-data',
        Cookie: `${jwt};${csrfToken.cookie}`,
        'CSRF-Token': csrfToken.token,
      },
    });

    if (response.status !== 201) throw new Error('Post failed');
    return response.data;
  } catch (error: unknown) {
    return { data: null, error, meta: null };
  }
}

export async function signup(payload: {
  username: string;
  password: string;
  firstName: string;
  lastName: string;
  phoneCountryCode: string;
  phoneNumber: string;
}): Promise<string> {
  CookieManager.clearAll();
  const csrfToken: { token: string; cookie: string } = await getCsrfToken();
  const response: AxiosResponse = await axios.post(
    `${Config.API_BASE_URL}/user/register`,
    payload,
    {
      headers: {
        'Content-Type': 'application/json',
        Cookie: csrfToken.cookie,
        'CSRF-Token': csrfToken.token,
      },
    },
  );

  // return JWT as the temporary token
  if (response.headers['set-cookie'] === undefined) throw new Error('No JWT found');
  return response.headers['set-cookie'][0];
}

export async function submitVerificationCode(code: string, tempToken: string): Promise<void> {
  CookieManager.clearAll();
  const csrfToken: { token: string; cookie: string } = await getCsrfToken();
  const response: AxiosResponse = await axios.post(
    `${Config.API_BASE_URL}/user/verify?code=${code}`,
    {},
    {
      headers: {
        Cookie: `${tempToken};${csrfToken.cookie}`,
        'CSRF-Token': csrfToken.token,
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

  // get CSRF Token
  const csrfToken: { token: string; cookie: string } = await getCsrfToken();

  // submit POST request
  const response: AxiosResponse = await axios.post(
    `${Config.API_BASE_URL}/user/${id}/followers`,
    { userIds },
    {
      headers: { Cookie: `${jwt};${csrfToken.cookie}`, 'CSRF-Token': csrfToken.token },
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

  // get CSRF Token
  const csrfToken: { token: string; cookie: string } = await getCsrfToken();

  // submit POST request
  const response: AxiosResponse = await axios.post(
    `${Config.API_BASE_URL}/user/${id}/following`,
    { userIds },
    {
      headers: { Cookie: `${jwt};${csrfToken.cookie}`, 'CSRF-Token': csrfToken.token },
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

  // get CSRF Token
  const csrfToken: { token: string; cookie: string } = await getCsrfToken();

  // submit POST request
  const response: AxiosResponse = await axios.post(
    `${Config.API_BASE_URL}/user/follow/${followUsername}`,
    {},
    {
      headers: { Cookie: `${jwt};${csrfToken.cookie}`, 'CSRF-Token': csrfToken.token },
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

  // get CSRF Token
  const csrfToken: { token: string; cookie: string } = await getCsrfToken();

  // submit POST request
  const response: AxiosResponse = await axios.post(
    `${Config.API_BASE_URL}/user/unfollow/${unfollowUsername}`,
    {},
    {
      headers: { Cookie: `${jwt};${csrfToken.cookie}`, 'CSRF-Token': csrfToken.token },
    },
  );
  return response.data;
}

export async function likePost(id: string): Promise<{ data: any; error: any; meta: any }> {
  CookieManager.clearAll();

  // get JWT
  const jwt: string | null = await AsyncStorage.getItem('jwt');
  if (jwt === null) throw new Error('No JWT found');

  // get CSRF Token
  const csrfToken: { token: string; cookie: string } = await getCsrfToken();

  // submit POST request
  const response: AxiosResponse = await axios.post(
    `${Config.API_BASE_URL}/p/${id}/like`,
    {},
    {
      headers: { Cookie: `${jwt};${csrfToken.cookie}`, 'CSRF-Token': csrfToken.token },
    },
  );
  return response.data;
}

export async function unlikePost(id: string): Promise<{ data: any; error: any; meta: any }> {
  CookieManager.clearAll();

  // get JWT
  const jwt: string | null = await AsyncStorage.getItem('jwt');
  if (jwt === null) throw new Error('No JWT found');

  // get CSRF Token
  const csrfToken: { token: string; cookie: string } = await getCsrfToken();

  // submit POST request
  const response: AxiosResponse = await axios.delete(`${Config.API_BASE_URL}/p/${id}/unlike`, {
    headers: { Cookie: `${jwt};${csrfToken.cookie}`, 'CSRF-Token': csrfToken.token },
  });
  return response.data;
}

export async function savePost(id: string): Promise<ApiResponse> {
  CookieManager.clearAll();

  // get JWT
  const jwt: string | null = await AsyncStorage.getItem('jwt');
  if (jwt === null) throw new Error('No JWT found');

  // get CSRF Token
  const csrfToken: { token: string; cookie: string } = await getCsrfToken();

  // submit POST request
  const response: AxiosResponse = await axios.post(
    `${Config.API_BASE_URL}/p/${id}/save`,
    {},
    {
      headers: { Cookie: `${jwt};${csrfToken.cookie}`, 'CSRF-Token': csrfToken.token },
    },
  );
  return response.data;
}

export async function unsavePost(id: string): Promise<ApiResponse> {
  CookieManager.clearAll();

  // get JWT
  const jwt: string | null = await AsyncStorage.getItem('jwt');
  if (jwt === null) throw new Error('No JWT found');

  // get CSRF Token
  const csrfToken: { token: string; cookie: string } = await getCsrfToken();

  // submit POST request
  const response: AxiosResponse = await axios.delete(`${Config.API_BASE_URL}/p/${id}/unsave`, {
    headers: { Cookie: `${jwt};${csrfToken.cookie}`, 'CSRF-Token': csrfToken.token },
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

  // get CSRF Token
  const csrfToken: { token: string; cookie: string } = await getCsrfToken();

  // submit POST request
  const response: AxiosResponse = await axios.put(`${Config.API_BASE_URL}/user/${id}`, updates, {
    headers: { Cookie: `${jwt};${csrfToken.cookie}`, 'CSRF-Token': csrfToken.token },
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

  // get CSRF Token
  const csrfToken: { token: string; cookie: string } = await getCsrfToken();

  // submit POST request
  const response: AxiosResponse = await axios.put(
    `${Config.API_BASE_URL}/user/${id}/password`,
    updates,
    {
      headers: { Cookie: `${jwt};${csrfToken.cookie}`, 'CSRF-Token': csrfToken.token },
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

  try {
    // clear all cookies
    CookieManager.clearAll();

    // get JWT
    const jwt: string | null = await AsyncStorage.getItem('jwt');
    if (jwt === null) throw new Error('No JWT found');

    // jwt CSRF-Token
    const csrfToken: { token: string; cookie: string } = await getCsrfToken();
    const response: AxiosResponse = await axios.put(
      `${Config.API_BASE_URL}/user/${username}/profile-picture`,
      data,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
          Cookie: `${jwt};${csrfToken.cookie}`,
          'CSRF-Token': csrfToken.token,
        },
      },
    );

    if (response.status !== 200) throw new Error('Post failed');
    return response.data;
  } catch (error: unknown) {
    return { data: null, error, meta: null };
  }
}

/**
 * Function to request a password reset
 * @param {string} username
 * @returns {ApiResponse}
 */
export async function requestPasswordReset(username: string): Promise<ApiResponse> {
  CookieManager.clearAll();

  // get CSRF Token
  const csrfToken: { token: string; cookie: string } = await getCsrfToken();

  // submit POST request
  const response: AxiosResponse = await axios.post(
    `${Config.API_BASE_URL}/user/password-reset/request`,
    { username },
    {
      headers: { Cookie: `${csrfToken.cookie}`, 'CSRF-Token': csrfToken.token },
    },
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

  // get CSRF Token
  const csrfToken: { token: string; cookie: string } = await getCsrfToken();

  // submit POST request
  const response: AxiosResponse = await axios.put(
    `${Config.API_BASE_URL}/user/password-reset/reset?${code}`,
    { password },
    {
      headers: { Cookie: `${csrfToken.cookie}`, 'CSRF-Token': csrfToken.token },
    },
  );

  return response.data;
}
