import { Outlet, useLoaderData } from '@remix-run/react';
import { GeolocateControl, Map, MapProvider, MapRef, Marker } from 'react-map-gl';
import styles from '~/styles/map.module.css';
import userListItemStyles from '~/styles/userListItem.module.css';
import { LoaderFunctionArgs, TypedResponse, json, redirect } from '@remix-run/node';
import { getToken } from '~/utils/session.server';
import { useCallback, useRef } from 'react';
import { request as gRequest, gql } from 'graphql-request';
import type { Event } from '~/types';

interface ISearchEvents {
  searchEvents: Event[];
}

export async function loader({
  request,
}: LoaderFunctionArgs): Promise<TypedResponse<{ events: Event[] }>> {
  const token: string | undefined = await getToken(request);
  if (!token) return redirect('/login');

  const query: string = gql`
    query searchEvents($query: String) {
      searchEvents(query: $query) {
        id
        address
        location {
          coordinates
        }
        hostId {
          id
          firstName
          profilePicture
        }
      }
    }
  `;

  try {
    const data: ISearchEvents = await gRequest<ISearchEvents>(
      'http://localhost:8080/graphql',
      query,
      {},
      { authorization: `Bearer ${token}` },
    );

    return json({ events: data.searchEvents });
  } catch (err: unknown) {
    return json({ events: [] });
  }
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
  const { events } = useLoaderData<typeof loader>();
  const modalRef = useRef<HTMLDivElement>(null);
  const pullBarRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapRef>(null);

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

    // calculate the new modal height from the cursor position
    const newHeight: number = window.innerHeight - deltaY;
    set(modalRef.current, 'height', `${newHeight}px`);
  }, []);

  const handleMouseDown = useCallback((event: React.MouseEvent | React.TouchEvent) => {
    set(pullBarRef.current, 'opacity', '0.6');
    set(modalRef.current, 'overflow-y', 'hidden');
  }, []);

  const handleMouseUp = useCallback((event: React.MouseEvent | React.TouchEvent) => {
    set(pullBarRef.current, 'opacity', '1');
    set(modalRef.current, 'overflow-y', 'auto');

    if (!modalRef.current) return;
    const newHeight: number = Number(
      modalRef.current?.style.getPropertyValue('height').slice(0, -2),
    );

    // if the new modal height is greater than 65% of the window height, maximize the modal window.
    // if the new modal height is less than 35% of the window height, close the modal.
    // else, set the modal height to 45% of the window height.
    if (newHeight > window.innerHeight * 0.65) {
      set(modalRef.current, 'height', '95vh');
    } else if (
      Math.abs(newHeight - window.innerHeight * 0.35) <
      Math.abs(newHeight - window.innerHeight * 0.45)
    ) {
      set(modalRef.current, 'height', '0vh');
    } else {
      set(modalRef.current, 'height', `45vh`);
    }
  }, []);

  return (
    <MapProvider>
      <Map
        id="map"
        mapboxAccessToken="pk.eyJ1Ijoic2ViYXhqIiwiYSI6ImNsZDFjb2NnZTM0eWgzbm4yanh3cDVjZXcifQ.jbAH6KBbV_xNKzm-QK2dCA"
        style={{ width: '100vw', height: '100vh' }}
        mapStyle="mapbox://styles/mapbox/light-v11"
        initialViewState={{
          zoom: 14,
          latitude: 37.8,
          longitude: -122.4,
        }}
        attributionControl={false}
        logoPosition="bottom-right"
        ref={mapRef}
      >
        <GeolocateControl />
        {events.map((event) => {
          return (
            <Marker
              key={event.id}
              longitude={event.location.coordinates[0]}
              latitude={event.location.coordinates[1]}
              anchor="bottom"
            >
              <img
                className={userListItemStyles.avatar}
                src={`https://cdn.zeebra.app/profile-pictures/${'02ec60cc-a617-4ca6-840f-4ad3d419dc4d'}-50`}
                alt="avatar"
              />
            </Marker>
          );
        })}
      </Map>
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
    </MapProvider>
  );
}
