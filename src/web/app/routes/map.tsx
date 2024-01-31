import { Outlet, useSearchParams } from '@remix-run/react';
import { Map } from 'react-map-gl';
import styles from '../styles/map.module.css';
import { LoaderFunctionArgs, TypedResponse, redirect } from '@remix-run/node';
import { getToken } from '~/utils/session.server';
import { useCallback, useState } from 'react';

export async function loader({
  request,
}: LoaderFunctionArgs): Promise<TypedResponse<never> | null> {
  const token: string | undefined = await getToken(request);
  if (!token) return redirect('/login');

  return null;
}

function isMouseEvent(event: React.MouseEvent | React.TouchEvent): event is React.MouseEvent {
  return 'clientY' in event;
}

function isTouchEvent(event: React.MouseEvent | React.TouchEvent): event is React.TouchEvent {
  return 'touches' in event;
}

export default function MapRoute(): JSX.Element {
  const [searchParams] = useSearchParams();
  const [latitude, setLatitude] = useState<number>(Number(searchParams.get('lat')) || 37.8);
  const [longitude, setLongitude] = useState<number>(Number(searchParams.get('lon')) || -122.4);
  const [zoom, setZoom] = useState<number>(14);
  const [modalHeight, setModalHeight] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStartY, setDragStartY] = useState<number>(0);

  const handlePullBarMove = useCallback((event: React.MouseEvent | React.TouchEvent) => {
    // Calculate the new position of the pull bar
    // const newPosition = event.clientY;
    let newPosition: number = 0;
    if (isMouseEvent(event)) {
      newPosition = event.clientY;
    } else if (isTouchEvent(event)) {
      newPosition = event.touches[0].clientY;
    }
    setModalHeight(newPosition);
  }, []);

  const handleMouseDown = useCallback((event: React.MouseEvent | React.TouchEvent) => {
    if (isMouseEvent(event)) {
      setDragStartY(event.clientY);
    } else if (isTouchEvent(event)) {
      setDragStartY(event.touches[0].clientY);
    }
    setIsDragging(true);
  }, []);

  const handleMouseUp = useCallback((event: React.MouseEvent | React.TouchEvent) => {
    setIsDragging(false);
  }, []);

  return (
    <>
      <Map
        mapboxAccessToken="pk.eyJ1Ijoic2ViYXhqIiwiYSI6ImNsZDFjb2NnZTM0eWgzbm4yanh3cDVjZXcifQ.jbAH6KBbV_xNKzm-QK2dCA"
        style={{ width: '100vw', height: '100vh', position: 'relative' }}
        mapStyle="mapbox://styles/mapbox/light-v11"
        onMove={(evt) => {
          setLatitude(evt.viewState.latitude);
          setLongitude(evt.viewState.longitude);
          setZoom(evt.viewState.zoom);
        }}
        viewState={{
          latitude,
          longitude,
          zoom,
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
      <div
        id="map-outlet-wrapper"
        className={styles.outletContainer}
        style={{ maxHeight: `calc(45% - ${modalHeight}px)`, transition: 'max-height 0.3s ease' }}
      >
        <div
          onTouchStart={handleMouseDown}
          onTouchEnd={handleMouseUp}
          onTouchCancel={handleMouseUp}
          onTouchMove={handlePullBarMove}
          onMouseMove={handlePullBarMove}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          className={styles.pullBarContainer}
        >
          <div className={styles.pullBar} />
        </div>
        <Outlet />
      </div>
    </>
  );
}
