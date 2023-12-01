import { Outlet } from '@remix-run/react';
import { Map } from 'react-map-gl';
import styles from '../styles/map.module.css'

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
        style={{ width: '100vw', height: '100vh' }}
        mapStyle="mapbox://styles/mapbox/light-v11"
        attributionControl={false}
        logoPosition="bottom-right"
      />
      <div className={styles.outlet}>
        <Outlet />
      </div>
    </>
  );
}
