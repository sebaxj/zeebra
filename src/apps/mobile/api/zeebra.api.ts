import AsyncStorage from '@react-native-async-storage/async-storage';
import CookieManager from '@react-native-cookies/cookies';
import axios, { AxiosResponse } from 'axios';

async function getCsrfToken(): Promise<{ token: string; cookie: string }> {
  try {
    const response: AxiosResponse = await axios.get('http://localhost:8080/csrf-token');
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
      'http://localhost:8080/user/login',
      { username, password },
      {
        headers: { 'Content-Type': 'application/json', Cookie: csrfToken.cookie, 'CSRF-Token': csrfToken.token },
      },
    );

    // store JWT in AsyncStorage
    if (response.headers['set-cookie'] === undefined) throw new Error('No JWT found');
    await AsyncStorage.setItem('jwt', response.headers['set-cookie'][0]);
  } catch (error: unknown) {
    console.log(error);
  }
}

/**
 * Private function to post the image to the server
 * @param {string} uri of image
 */
export async function postImage(uri: string): Promise<{ data: any; error: any; meta: any }> {
  // construct the data form
  const data = new FormData();
  data.append('media', { uri, name: 'post.jpg', type: 'image/jpeg' });
  data.append('location', 'NEW YORK, NY');

  try {
    // clear all cookies
    CookieManager.clearAll();

    // get JWT
    let jwt: string | null = await AsyncStorage.getItem('jwt');
    if (jwt == null) {
      await login();
      jwt = await AsyncStorage.getItem('jwt');
      if (jwt == null) throw new Error('No JWT found');
    }

    // jwt CSRF-Token
    const csrfToken: { token: string; cookie: string } = await getCsrfToken();
    const response: AxiosResponse = await axios.post('http://localhost:8080/p/create', data, {
      headers: {
        'Content-Type': 'multipart/form-data',
        Cookie: `${jwt};${csrfToken.cookie}`,
        'CSRF-Token': csrfToken.token,
      },
    });
    return response.data;
  } catch (error: unknown) {
    return { data: null, error, meta: null };
  }
}
