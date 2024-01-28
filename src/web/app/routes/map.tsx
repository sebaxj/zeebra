import { Outlet } from '@remix-run/react';
import { Map } from 'react-map-gl';
import styles from '../styles/map.module.css';
import { LoaderFunctionArgs, TypedResponse, redirect } from '@remix-run/node';
import { getToken } from '~/utils/session.server';

export async function loader({
  request,
}: LoaderFunctionArgs): Promise<TypedResponse<never> | null> {
  const token: string | undefined = await getToken(request);
  if (!token) return redirect('/login');

  return null;
}

export default function MapRoute(): JSX.Element {
  return (
    <>
      <Map
        mapboxAccessToken="pk.eyJ1Ijoic2ViYXhqIiwiYSI6ImNsZDFjb2NnZTM0eWgzbm4yanh3cDVjZXcifQ.jbAH6KBbV_xNKzm-QK2dCA"
        initialViewState={{
          longitude: -122.4,
          latitude: 37.8,
          zoom: 14,
        }}
        style={{ width: '100vw', height: '100vh', position: 'relative' }}
        mapStyle="mapbox://styles/mapbox/light-v11"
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
