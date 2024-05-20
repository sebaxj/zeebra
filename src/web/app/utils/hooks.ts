import axios, { AxiosError, AxiosResponse } from 'axios';
import request, { GraphQLClient, gql } from 'graphql-request';
import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { Feature, FeatureCollection } from '~/types';
import { getErrorMessage } from './util';

interface UseMediaQueryOptions {
  defaultValue?: boolean;
  initializeWithValue?: boolean;
}

const IS_SERVER = typeof window === 'undefined';
const client: GraphQLClient = new GraphQLClient('http://localhost:8080/graphql');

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
          if (err.code !== 'ERR_CANCELLED') {
            setError(err.message);
          }
        });
    },
    [],
  );

  return [getFeaturesFromAddress, { features, error, setFeatures }];
}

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
          if (err.code !== 'ERR_CANCELLED') {
            setError(err.message);
          }
        });
    },
    [],
  );

  return [getFeaturesFromCoords, { features, error }];
}

const useIsomorphicLayoutEffect: (
  effect: React.EffectCallback,
  deps?: React.DependencyList | undefined,
) => void = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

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

function useReqeustVerificationCode(): [
  requestVerificationCode: (
    phoneCountryCode: string,
    phoneNumber: string,
    options?: {
      controller?: AbortController;
      callback?: () => void;
    },
  ) => void,
  {
    error: string | null;
    isLoading: boolean;
  },
] {
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const requestVerificationCode = useCallback(
    (
      phoneCountryCode: string,
      phoneNumber: string,
      options?: {
        controller?: AbortController;
        callback?: () => void;
      },
    ) => {
      const document: string = gql`
        mutation VerificationRequest($phoneCountryCode: String!, $phoneNumber: String!) {
          requestVerificationCode(
            data: { phoneCountryCode: $phoneCountryCode, phoneNumber: $phoneNumber }
          ) {
            id
          }
        }
      `;

      setIsLoading(true);
      client
        .request({
          document,
          variables: { phoneCountryCode, phoneNumber },
          signal: options?.controller?.signal,
        })
        .then(() => {
          setError(null);
          if (options?.callback) {
            options.callback();
          }
        })
        .catch((err: unknown) => {
          if ((err as Error).name !== 'AbortError') {
            setError(getErrorMessage(err) ?? 'An unknown error occurred');
          }
        })
        .finally(() => setIsLoading(false));
    },
    [],
  );

  return [requestVerificationCode, { error, isLoading }];
}

export {
  useGetFeaturesFromAddress,
  useMediaQuery,
  useIsomorphicLayoutEffect,
  useGetFeaturesFromCoords,
  useReqeustVerificationCode,
};
