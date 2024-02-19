import { Outlet, useSearchParams } from '@remix-run/react';
import { Map } from 'react-map-gl';
import styles from '../styles/map.module.css';
import { LoaderFunctionArgs, TypedResponse, redirect } from '@remix-run/node';
import { getToken } from '~/utils/session.server';
import { useCallback, useRef, useState } from 'react';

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

function set(element: HTMLElement | null, property: string, value: string): void {
  if (element) {
    element.style.setProperty(property, value);
  }
}

export default function MapRoute(): JSX.Element {
  const [searchParams] = useSearchParams();
  const [latitude, setLatitude] = useState<number>(Number(searchParams.get('lat')) || 37.8);
  const [longitude, setLongitude] = useState<number>(Number(searchParams.get('lon')) || -122.4);
  const [zoom, setZoom] = useState<number>(14);
  const modalRef = useRef<HTMLDivElement>(null);
  const pullBarRef = useRef<HTMLDivElement>(null);

  const handlePullBarMove = useCallback((event: React.MouseEvent | React.TouchEvent) => {
    if (!modalRef.current) return;

    // get the cursor posititon
    let deltaY: number;
    if (isMouseEvent(event)) {
      deltaY = event.clientY;
    } else if (isTouchEvent(event)) {
      deltaY = event.touches[0].clientY;
    } else {
      return;
    }

    // calculate the new modal height
    const newHeight: number = window.innerHeight - deltaY;

    // if the new modal height is greater than 65% of the window height, maximize the modal window.
    // if the new modal height is less than 30% of the window height, close the modal.
    // else, set the modal height
    if (newHeight > window.innerHeight * 0.5) {
      set(modalRef.current, 'height', '95vh');
    } else if (newHeight < window.innerHeight * 0.4) {
      set(modalRef.current, 'height', '0vh');
    } else {
      set(modalRef.current, 'height', `${newHeight}px`);
    }
  }, []);

  const handleMouseDown = useCallback((event: React.MouseEvent | React.TouchEvent) => {
    set(pullBarRef.current, 'opacity', '0.6');
    set(modalRef.current, 'overflow-y', 'hidden');
  }, []);

  const handleMouseUp = useCallback((event: React.MouseEvent | React.TouchEvent) => {
    set(pullBarRef.current, 'opacity', '1');
    set(modalRef.current, 'overflow-y', 'auto');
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
      <div id="map-outlet-wrapper" className={styles.outletContainer} ref={modalRef}>
        <div
          onTouchStart={handleMouseDown}
          onTouchEnd={handleMouseUp}
          onTouchCancel={handleMouseUp}
          onTouchMove={handlePullBarMove}
          onMouseMove={handlePullBarMove}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          className={styles.pullBarContainer}
          ref={pullBarRef}
        >
          <div className={styles.pullBar} />
        </div>
        <Outlet />
      </div>
    </>
  );
}
