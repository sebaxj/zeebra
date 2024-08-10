import axios, { AxiosError, AxiosResponse } from 'axios';
import request, { gql } from 'graphql-request';
import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { Feature, FeatureCollection, IRequestVerificationCode } from '~/types';
import { getErrorMessage } from './util';

interface UseMediaQueryOptions {
  defaultValue?: boolean;
  initializeWithValue?: boolean;
}

// window.ENV holds server environment variables we place into the browser
// in the root component
declare global {
  interface Window {
    ENV: Record<string, string | undefined>;
  }
}

const IS_SERVER = typeof window === 'undefined';

/**
 * Get GeoJSON features from an address
 */
function useGetFeaturesFromAddress(): [
  getFeaturesFromAddress: (
    arg: string,
    controller: AbortController,
    boundingBox?: [[number, number], [number, number]],
  ) => void,
  {
    features: Feature[];
    error: string | null;
    setFeatures: typeof setFeatures;
  },
] {
  const [features, setFeatures] = useState<Feature[]>([]);
  const [error, setError] = useState<string | null>(null);

  const getFeaturesFromAddress = useCallback(
    (
      arg: string,
      controller: AbortController,
      boundingBox?: [[number, number], [number, number]],
    ) => {
      let query = `https://nominatim.openstreetmap.org/search?q=${arg}&format=geojson&limit=8&namedetails=1&addressdetails=1`;
      if (boundingBox) {
        query += `&viewbox=${encodeURIComponent(boundingBox[0][0])},${encodeURIComponent(
          boundingBox[0][1],
        )},${encodeURIComponent(boundingBox[1][0])},${encodeURIComponent(
          boundingBox[1][1],
        )}&bounded=0`;
      }
      axios
        .get<FeatureCollection>(query, { signal: controller.signal })
        .then((response: AxiosResponse<FeatureCollection, any>) => {
          setFeatures(response.data.features);
        })
        .catch((err: AxiosError) => {
          if (err.code !== 'ERR_CANCELED') {
            setError(err.message);
          }
        });
      /*
      setFeatures([{
        type: 'place',
        properties: {
          place_id: 1,
          osm_id: 1,
          osm_type: 'place',
          display_name: 'Another Place, Place',
          place_rank: 1,
          category: 'place',
          type: 'place',
          importance: 1,
          icon: '',
          address: {
            amenity: '',
            house_number: '123',
            road: 'Little Lane',
            village: 'Town',
            county: '',
            state: 'VT',
            'ISO3166-2-lvl4': '',
            postcode: '12345',
            country: 'US',
            country_code: 'US',
          },
          namedetails: {
            name: 'Another Place, Place',
            'name:en': '',
            alt_name: '',
            old_name: '',
        },
        },
        bbox: [1, 1],
        geometry: {
          type: 'Point',
          coordinates: [1, 1],
        }
      }])
      */
    },
    [],
  );

  return [getFeaturesFromAddress, { features, error, setFeatures }];
}

/**
 * Get GeoJSON features from coordinates
 */
function useGetFeaturesFromCoords(): [
  getFeaturesFromCoords: (
    latitude: number,
    longitude: number,
    controller: AbortController,
    boundingBox?: [[number, number], [number, number]],
  ) => void,
  {
    features: Feature[];
    error: string | null;
  },
] {
  const [features, setFeatures] = useState<Feature[]>([]);
  const [error, setError] = useState<string | null>(null);

  const getFeaturesFromCoords = useCallback(
    (
      latitude: number,
      longitude: number,
      controller: AbortController,
      boundingBox?: [[number, number], [number, number]],
    ) => {
      let query = `https://nominatim.openstreetmap.org/reverse?lat=${encodeURIComponent(
        latitude,
      )}&lon=${encodeURIComponent(
        longitude,
      )}&format=geojson&limit=8&namedetails=1&addressdetails=1`;
      if (boundingBox) {
        query += `&viewbox=${encodeURIComponent(boundingBox[0][0])},${encodeURIComponent(
          boundingBox[0][1],
        )},${encodeURIComponent(boundingBox[1][0])},${encodeURIComponent(
          boundingBox[1][1],
        )}&bounded=0`;
      }
      axios
        .get<FeatureCollection>(query, { signal: controller.signal })
        .then((response: AxiosResponse<FeatureCollection, any>) => {
          setFeatures(response.data.features);
        })
        .catch((err: AxiosError) => {
          if (err.code !== 'ERR_CANCELED') {
            setError(err.message);
          }
        });
    },
    [],
  );

  return [getFeaturesFromCoords, { features, error }];
}

/**
 * Resend SMS verification code
 */
function useResendSmsCode(): [
  resendSmsCode: (phoneCountryCode: string, phoneNumber: string) => Promise<void>,
  {
    error: string | null;
  },
] {
  const [error, setError] = useState<string | null>(null);

  async function resendSmsCode(phoneCountryCode: string, phoneNumber: string): Promise<void> {
    const document: string = gql`
      query VerificationRequest($phoneCountryCode: String!, $phoneNumber: String!) {
        requestVerificationCode(
          data: { phoneCountryCode: $phoneCountryCode, phoneNumber: $phoneNumber }
        ) {
          phoneCountryCode
          phoneNumber
        }
      }
    `;
    try {
      await request<IRequestVerificationCode>({
        url: `${window.ENV.API_URL}/graphql`,
        document,
        variables: {
          phoneCountryCode: `+${phoneCountryCode}`,
          phoneNumber,
        },
      });
    } catch (err: unknown) {
      setError(getErrorMessage(err) ?? 'An unknown error occurred');
    }
  }

  return [resendSmsCode, { error }];
}

/**
 * Use isomorphic layout effect for SSR
 */
const useIsomorphicLayoutEffect: (
  effect: React.EffectCallback,
  deps?: React.DependencyList | undefined,
) => void = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Hook to get the value of a media query
 */
function useMediaQuery(
  query: string,
  { defaultValue = false, initializeWithValue = true }: UseMediaQueryOptions = {},
): boolean {
  const getMatches = (q: string): boolean => {
    if (IS_SERVER) {
      return defaultValue;
    }
    return window.matchMedia(q).matches;
  };

  const [matches, setMatches] = useState<boolean>(() => {
    if (initializeWithValue) {
      return getMatches(query);
    }
    return defaultValue;
  });

  // Handles the change event of the media query.
  function handleChange(): void {
    setMatches(getMatches(query));
  }

  useIsomorphicLayoutEffect(() => {
    const matchMedia = window.matchMedia(query);

    // Triggered at the first client-side load and if query changes
    handleChange();
    matchMedia.addEventListener('change', handleChange);

    return () => {
      matchMedia.removeEventListener('change', handleChange);
    };
  }, [query]);

  return matches;
}

/**
 * Prevent swipe-back gestures on mobile devices.
 */
function usePreventSwipeBack(): void {
  useEffect(() => {
    function onTouchStart(event: TouchEvent): void {
      if (event.touches.length === 1) {
        const touch = event.touches[0];

        if (touch.clientX < window.innerWidth * 0.1 || touch.clientX > window.innerWidth * 0.9) {
          event.preventDefault();
        }
      }
    }

    window.addEventListener('touchstart', onTouchStart, { passive: false });

    return () => {
      window.removeEventListener('touchstart', onTouchStart);
    };
  }, []);
}

export {
  useGetFeaturesFromAddress,
  useGetFeaturesFromCoords,
  useResendSmsCode,
  useMediaQuery,
  useIsomorphicLayoutEffect,
  usePreventSwipeBack,
};
