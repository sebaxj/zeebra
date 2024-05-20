import {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  TypedResponse,
  json,
  redirect,
} from '@remix-run/node';
import { useLoaderData } from '@remix-run/react';
import { request as gRequest, gql } from 'graphql-request';
import { jwtDecode } from 'jwt-decode';
import { getToken } from '~/utils/session.server';
import styles from '~/styles/event.module.css';
import { useEffect, useMemo } from 'react';
import UserList from '~/components/UserList';
import type { Event, Jwt } from '~/types';
import ResponseButtons from '~/components/ResponseButtons';
import { useMap } from 'react-map-gl';

/**
 * Helper function to format the date and time of the event.
 * @param {string} time - The time of the event in ISO 8601 format.
 * @returns {string} The formatted date and time.
 */
function formatDate(time: string): string {
  const date = new Date(time);
  const isToday = date.toDateString() === new Date().toDateString();
  const options: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: 'numeric' };
  const [dateString, localeTime] = [
    date.toDateString().split(' ').slice(0, 3).join(' '),
    date.toLocaleTimeString([], options),
  ];

  return `${isToday ? 'Today' : dateString}, ${localeTime}`;
}

interface IGetEvent {
  getEvent: Event;
}

async function loader({
  params,
  request,
}: LoaderFunctionArgs): Promise<TypedResponse<{ event: Event; token: string | undefined }>> {
  const token: string | undefined = await getToken(request);

  const query: string = gql`
    query GetEvent($id: ID!) {
      getEvent(id: $id) {
        id
        description
        address
        time
        public
        location {
          coordinates
        }
        hostId {
          id
          firstName
        }
        responses {
          id
          userId {
            id
            username
            profilePicture
            firstName
            lastName
          }
          response
        }
      }
    }
  `;

  try {
    const data: IGetEvent = await gRequest<IGetEvent>(
      'http://localhost:8080/graphql',
      query,
      { id: params.eventId },
      { authorization: `Bearer ${token}` },
    );

    return json({ event: data.getEvent, token });
  } catch (err: unknown) {
    return redirect('/map');
  }
}

export default function EventRoute(): JSX.Element {
  const { event, token } = useLoaderData<typeof loader>();
  const { map } = useMap();

  // Fly to the event location when the component mounts.
  useEffect(() => {
    map?.flyTo({
      center: [event.location.coordinates[0], event.location.coordinates[1]],
      zoom: 14,
    });
  }, [event.location.coordinates, map]);

  const userId: string | undefined = useMemo(
    () => (token ? jwtDecode<Jwt>(token).id : undefined),
    [token],
  );
  const header: string = useMemo(() => {
    if (event.hostId.id === userId) {
      return `You ${event.public ? 'publicly' : 'privately'} invited people to`;
    }
    if (event.public) {
      return `${event.hostId.firstName} invited you to`;
    }

    return 'Someone invited you to';
  }, [event.hostId.id, userId, event.public, event.hostId.firstName]);

  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <p className={styles.headerSm}>{header}</p>
        <p className={`${styles.headerLg} ${styles.textCenter}`}>
          {event.description ? `${event.description} at` : ''} {event.address}
        </p>
        <p className={styles.headerSm}>{formatDate(event.time)}</p>
      </div>
      <div className={styles.content}>
        <UserList responses={event.responses} isHost={userId === event.hostId.id} userId={userId} />
      </div>
      {event.hostId.id !== userId && (
        <ResponseButtons responses={event.responses} userId={userId} eventId={event.id} />
      )}
    </div>
  );
}

async function action({
  request,
}: ActionFunctionArgs): Promise<TypedResponse<{ event: Event }> | null> {
  const formData = await request.formData();
  const rsvp: string | undefined =
    formData.get('yes')?.toString() ?? formData.get('no')?.toString();
  const id: string | undefined = formData.get('eventId')?.toString();
  const token: string | undefined = await getToken(request);

  if (!id) {
    return null;
  }

  if (!rsvp) {
    return null;
  }

  if (!token) {
    // require the user to be logged in to RSVP to an event
    return redirect(`/login?eventid=${id}&rsvp=${rsvp}`);
  }

  const mutation: string = gql`
    mutation UpdateEventRSVP($rsvp: String!, $id: ID!) {
      updateEventRSVP(rsvp: $rsvp, id: $id) {
        id
        description
        address
        time
        public
        location {
          coordinates
        }
        hostId {
          id
          firstName
        }
        responses {
          id
          userId {
            id
            username
            profilePicture
            firstName
            lastName
          }
          response
        }
      }
    }
  `;

  try {
    const data: IGetEvent = await gRequest<IGetEvent>(
      'http://localhost:8080/graphql',
      mutation,
      {
        rsvp,
        id,
      },
      { authorization: `Bearer ${token}` },
    );
    return json({ event: data.getEvent });
  } catch (err: unknown) {
    return null;
  }
}

export { action, loader };
