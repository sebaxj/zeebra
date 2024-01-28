import { Outlet, useSearchParams } from '@remix-run/react';
import { Map } from 'react-map-gl';
import styles from '../styles/map.module.css';
import { LoaderFunctionArgs, TypedResponse, redirect } from '@remix-run/node';
import { getToken } from '~/utils/session.server';
import { useState } from 'react';

export async function loader({
  request,
}: LoaderFunctionArgs): Promise<TypedResponse<never> | null> {
  const token: string | undefined = await getToken(request);
  if (!token) return redirect('/login');

  return null;
}

export default function MapRoute(): JSX.Element {
  const [searchParams] = useSearchParams();
  const [latitude, setLatitude] = useState<number>(Number(searchParams.get('lat')) || 37.8);
  const [longitude, setLongitude] = useState<number>(Number(searchParams.get('lon')) || -122.4);

  return (
    <>
      <Map
        mapboxAccessToken="pk.eyJ1Ijoic2ViYXhqIiwiYSI6ImNsZDFjb2NnZTM0eWgzbm4yanh3cDVjZXcifQ.jbAH6KBbV_xNKzm-QK2dCA"
        style={{ width: '100vw', height: '100vh', position: 'relative' }}
        mapStyle="mapbox://styles/mapbox/light-v11"
        onMove={(evt) => {
          setLatitude(evt.viewState.latitude);
          setLongitude(evt.viewState.longitude);
        }}
        viewState={{
          latitude,
          longitude,
          zoom: 14,
          bearing: 0,
          pitch: 0,
          padding: {
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
          },
        }}
        attributionControl={false}
        logoPosition="bottom-right"
      />
      <div id="map-outlet-wrapper" className={styles.outletContainer}>
        <div className={styles.pullBarContainer}>
          <div className={styles.pullBar} />
        </div>
        <Outlet />
      </div>
    </>
  );
}
