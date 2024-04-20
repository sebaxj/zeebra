import axios, { AxiosError, AxiosResponse, CancelToken } from 'axios';
import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { Feature, FeatureCollection } from '~/types';

interface UseMediaQueryOptions {
  defaultValue?: boolean;
  initializeWithValue?: boolean;
}

const IS_SERVER = typeof window === 'undefined';

function useGetFeaturesFromAddress(): [
  getFeaturesFromAddress: (
    arg: string,
    cancelToken: CancelToken,
    boundingBox?: [[number, number], [number, number]],
  ) => void,
  {
    features: Feature[];
    error: string | null;
  },
] {
  const [features, setFeatures] = useState<Feature[]>([]);
  const [error, setError] = useState<string | null>(null);

  const getFeaturesFromAddress = useCallback(
    (arg: string, cancelToken: CancelToken, boundingBox?: [[number, number], [number, number]]) => {
      let query = `https://nominatim.openstreetmap.org/search?q=${arg}&format=geojson&limit=8&namedetails=1&addressdetails=1`;
      if (boundingBox) {
        query += `&viewbox=${encodeURIComponent(boundingBox[0][0])},${encodeURIComponent(
          boundingBox[0][1],
        )},${encodeURIComponent(boundingBox[1][0])},${encodeURIComponent(
          boundingBox[1][1],
        )}&bounded=0`;
      }
      // FIX: remove for production. Right now, this will just return a constant Feature
      setFeatures([
        {
          type: 'Feature',
          properties: {
            place_id: 371663561,
            osm_type: 'relation',
            osm_id: 175905,
            place_rank: 10,
            category: 'boundary',
            type: 'administrative',
            importance: 0.8175766114518461,
            addresstype: 'city',
            name: 'New York',
            display_name: 'New York, United States',
            address: {
              city: 'New York',
              state: 'New York',
              'ISO3166-2-lvl4': 'US-NY',
              country: 'United States',
              country_code: 'us',
            },
            namedetails: {
              name: 'City of New York',
              'name:ar': 'نيويورك',
              'name:be': 'Нью-Ёрк',
              'name:br': 'New York',
              'name:ca': 'Nova York',
              'name:cs': 'New York',
              'name:cy': 'Efrog Newydd',
              'name:de': 'New York',
              'name:el': 'Νέα Υόρκη',
              'name:en': 'New York',
              'name:eo': 'Novjorko',
              'name:es': 'Nueva York',
              'name:fa': 'نیویورک',
              'name:fr': 'New York',
              'name:gl': 'Nova York',
              'name:he': 'ניו יורק',
              'name:hi': 'न्यूयॊर्क्',
              'name:hr': 'New York',
              'name:is': 'Nýja Jórvík',
              'name:it': 'New York',
              'name:ja': 'ニューヨーク',
              'name:kn': 'ನ್ಯೂಯೊರ್ಕ್',
              'name:ko': '뉴욕',
              'name:oc': 'Nòva York',
              'name:pl': 'Nowy Jork',
              'name:pt': 'Nova Iorque',
              'name:ru': 'Нью-Йорк',
              'name:te': 'న్యూయొర్క్',
              'name:uk': 'Нью-Йорк',
              'name:vi': 'New York',
              'name:zh': '纽约/紐約',
              alt_name: 'New York City',
              loc_name: 'Big Apple',
              'name:jbo': '.nu,IORK.',
              short_name: 'NYC',
              _place_name: 'New York',
              'alt_name:it': 'Nuova York',
              'alt_name:pt': 'Cidade de Nova Iorque',
              'alt_name:vi':
                'Thành phố New York;Thành phố Nữu Ước;Thành phố Nữu Ước;Niu Oóc;Thành phố Niu Oóc',
              'old_name:cs': 'Nový York',
              'old_name:it': 'Nuova York',
              'name:zh-Hans': '纽约',
              'name:zh-Hant': '紐約',
              'name:bn': 'নিউ ইয়র্ক',
              'name:ga': 'Nua-Eabhrac',
              'name:pa': 'ਨਿਊਯਾਰਕ',
              'name:sr': 'Њујорк',
              'name:tt': 'Ниюрык',
              'name:ur': 'نیو یارک',
              'name:be-tarask': 'Нью-Ёрк',
              'name:arc': 'ܢܝܘ ܝܘܪܩ',
              'name:azb': 'نیویورک',
              'name:grc': 'Νέον Ἐβόρακον',
              'name:moh': 'Ka’nón:no',
              'name:see': 'Tganö:do’',
              'name:syc': 'ܢܝܘ ܝܘܪܩ',
              'name:win': 'Kšeexete',
              'loc_name:es': 'La Gran Manzana',
              'loc_name:fr': 'La Grosse Pomme',
              'old_name:es': 'Nueva Ámsterdam',
              'old_name:fr': 'La Nouvelle-Amsterdam',
              official_name: 'City of New York',
              'old_name:1624-1664': 'Nieuw-Amsterdam',
              'old_name:1673-1674': 'Nieuw-Oranje',
              'old_name:en:1624-1664': 'New Amsterdam',
              'old_name:en:1673-1674': 'New Orange',
            },
          },
          bbox: [-74.258843, 40.476578, -73.700233, 40.91763],
          geometry: { type: 'Point', coordinates: [-74.0060152, 40.7127281] },
        },
      ]);
      /* axios
        .get<FeatureCollection>(query)
        .then((response: AxiosResponse<FeatureCollection, any>) => {
          setFeatures(response.data.features);
        })
        .catch((err: AxiosError) => {
          setError(err.message);
        }); */
    },
    [],
  );

  return [getFeaturesFromAddress, { features, error }];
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

export { useGetFeaturesFromAddress, useMediaQuery, useIsomorphicLayoutEffect };
