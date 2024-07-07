import { Outlet, useLoaderData, useLocation, useNavigate } from '@remix-run/react';
import {
  GeolocateControl,
  GeolocateResultEvent,
  Map,
  MapProvider,
  MapRef,
  Marker,
} from 'react-map-gl';
import styles from '~/styles/map.module.css';
import { LoaderFunctionArgs, TypedResponse, json, redirect } from '@remix-run/node';
import { getToken } from '~/utils/session.server';
import { useCallback, useEffect, useRef, useState } from 'react';
import { request as gRequest, gql } from 'graphql-request';
import type { Event } from '~/types';
import { Invite } from '~/icons';
import { set, unset } from '~/utils/dom';
import Avatar from '~/components/Avatar';

interface ISearchEvents {
  searchEvents: Event[];
}

export async function loader({
  request,
}: LoaderFunctionArgs): Promise<TypedResponse<{ events: Event[]; mapboxAccessToken: string }>> {
  const token: string | undefined = await getToken(request);

  if (!token && !request.url.includes('/event/')) {
    // if the user is not logged in and not trying to view an event, redirect to the login page
    return redirect('/login');
  }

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
          lastName
          profilePicture
        }
      }
    }
  `;

  try {
    const data: ISearchEvents = await gRequest<ISearchEvents>(
      `${process.env.API_URL}/graphql`,
      query,
      {},
      { Authorization: `Bearer ${token}` },
    );

    return json({
      events: data.searchEvents,
      mapboxAccessToken: process.env.MAPBOX_ACCESS_TOKEN ?? '',
    });
  } catch (err: unknown) {
    return json({ events: [], mapboxAccessToken: process.env.MAPBOX_ACCESS_TOKEN ?? '' });
  }
}

function isMouseEvent(
  event: React.MouseEvent | React.TouchEvent | MouseEvent,
): event is React.MouseEvent {
  return 'clientY' in event;
}

function isTouchEvent(
  event: React.MouseEvent | React.TouchEvent | MouseEvent,
): event is React.TouchEvent {
  return 'touches' in event;
}

export default function MapLayout(): JSX.Element {
  const { events, mapboxAccessToken } = useLoaderData<typeof loader>();
  const modalRef = useRef<HTMLDivElement>(null);
  const pullBarRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapRef>(null);
  const geolocateRef = useRef<mapboxgl.GeolocateControl>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const mouseRef = useRef<boolean>(false);
  const [userLocation, setUserLocation] = useState<GeolocationPosition | null>(null);

  /**
   * Handle the mouse move or touch event on the pull bar
   * Adjust the modal height based on the cursor position
   * @param event - The mouse move or touch event
   * @returns void
   */
  const handlePullBarMove = useCallback(
    (event: React.MouseEvent | React.TouchEvent | MouseEvent) => {
      if (!modalRef.current) return;
      if (!mouseRef.current) return;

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
      set(modalRef.current, { height: `${newHeight}px` });
    },
    [],
  );

  /**
   * Handle the mouse down or touch event on the pull bar
   * Toggles the pullbar opacity, sets the document overflow to hidden, and disables user selection
   * @param event - The mouse down or touch event
   * @returns void
   */
  const handleMouseDown = useCallback((event: React.MouseEvent | React.TouchEvent) => {
    mouseRef.current = true;
    set(pullBarRef.current, { opacity: '0.6' });
    set(modalRef.current, { overflow: 'hidden' });
    set(document.body, { 'overflow-y': 'hidden' });
  }, []);

  /**
   * Handle the mouse up or touch event on the pull bar
   * Toggles the pullbar opacity, sets the document overflow to hidden, and disables user selection
   * Snap the modal to the top, bottom, or middle of the window based on the new height
   * @param event - The mouse up or touch event
   * @returns void
   */
  const handleMouseUp = useCallback((event: React.MouseEvent | React.TouchEvent | MouseEvent) => {
    // check if the modal was being dragged and if not return
    if (!mouseRef.current) return;
    mouseRef.current = false;

    set(pullBarRef.current, { opacity: '1' });

    if (!modalRef.current) return;
    const newHeight: number = Number(
      modalRef.current.style.getPropertyValue('height').slice(0, -2),
    );

    // if the new modal height is greater than 65% of the window height, maximize the modal window.
    // if the new modal height is less than 35% of the window height, close the modal.
    // else, set the modal height to 45% of the window height.
    const newProperties: Record<string, string> = {
      height: '45vh',
    };
    if (newHeight > window.innerHeight * 0.65) {
      newProperties.height = '95vh';
    } else if (
      Math.abs(newHeight - window.innerHeight * 0.3) <
      Math.abs(newHeight - window.innerHeight * 0.4)
    ) {
      newProperties.height = '0vh';
      navigate('/');
    }
    set(modalRef.current, newProperties);
    unset(modalRef.current, 'overflow');
    unset(document.body, 'overflow-y');
  }, []);

  useEffect(() => {
    // add an event listener to handle mouse up and move events for mouse users
    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('mousemove', handlePullBarMove);
    set(document.documentElement, { 'overscroll-behavior': 'none' });
    set(document.body, { 'overscroll-behavior': 'none' });
    set(modalRef.current, { 'overscroll-behavior': 'none' });

    return () => {
      document.removeEventListener('mouseup', handleMouseUp);
      document.addEventListener('mousemove', handlePullBarMove);
      unset(document.documentElement, 'overscroll-behavior');
      unset(document.body, 'overscroll-behavior');
    };
  }, []);

  useEffect(() => {
    // initialize the modal height to 45% of the window height
    if (!location.pathname.includes('/event/')) return;
    set(modalRef.current, { height: `45vh` });
  }, [location.pathname]);

  /**
   * Store the user's location in state
   */
  const onGeolocate = useCallback((e: GeolocateResultEvent) => {
    setUserLocation(e);
  }, []);

  /**
   * Fly to the users location when the geolocation control loads.
   */
  useEffect(() => {
    if (location.pathname.includes('event')) {
      return;
    }
    if (events.length === 0) {
      geolocateRef.current?.trigger();
    }
  }, [geolocateRef.current]);

  return (
    <MapProvider>
      <Map
        id="map"
        mapboxAccessToken={mapboxAccessToken}
        style={{ width: '100vw', height: '100vh' }}
        mapStyle="mapbox://styles/mapbox/light-v11"
        attributionControl={false}
        logoPosition="bottom-right"
        ref={mapRef}
        onLoad={() => {
          // when the map loads, fly to the first event if there are any, otherwise fly to the user's location
          // unless the user is already on an event page
          if (location.pathname.includes('event')) {
            return;
          }
          if (events.length > 0) {
            mapRef.current?.flyTo({
              center: [events[0].location.coordinates[0], events[0].location.coordinates[1]],
              zoom: 14,
            });
          }
        }}
      >
        <GeolocateControl ref={geolocateRef} onGeolocate={onGeolocate} />
        {events.map((event) => {
          return (
            <Marker
              key={event.id}
              longitude={event.location.coordinates[0]}
              latitude={event.location.coordinates[1]}
              anchor="bottom"
              onClick={() => navigate(`/event/${event.id}`)}
            >
              <Avatar firstName={event.hostId.firstName} lastName={event.hostId.lastName} />
            </Marker>
          );
        })}
      </Map>
      <div
        className={styles.inviteButton}
        onClick={() => {
          if (!userLocation) {
            geolocateRef.current?.once('geolocate', (e) => {
              navigate('/invite', {
                state: {
                  location: {
                    latitude: (e as GeolocateResultEvent).coords.latitude,
                    longitude: (e as GeolocateResultEvent).coords.longitude,
                  },
                },
              });
            });
            geolocateRef.current?.once('error', () => {
              navigate('/invite');
            });
            geolocateRef.current?.trigger();
          } else {
            navigate('/invite', {
              state: {
                location: {
                  latitude: userLocation.coords.latitude,
                  longitude: userLocation.coords.longitude,
                },
              },
            });
          }
        }}
      >
        <Invite size={32} color="#F8F8FF" />
      </div>
      <div id="map-outlet-wrapper" className={styles.outletContainer} ref={modalRef}>
        <div
          onTouchStart={handleMouseDown}
          onTouchEnd={handleMouseUp}
          onTouchCancel={handleMouseUp}
          onTouchMove={handlePullBarMove}
          onMouseDown={handleMouseDown}
          className="absolute top-0 w-full flex justify-center py-3"
          ref={pullBarRef}
        >
          <div className="h-1.5 w-10 rounded bg-light-gray" />
        </div>
        <Outlet />
      </div>
    </MapProvider>
  );
}
