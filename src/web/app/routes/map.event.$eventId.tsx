import {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  TypedResponse,
  json,
  redirect,
} from '@remix-run/node';
import { useLoaderData, useSearchParams } from '@remix-run/react';
import { request as gRequest, gql } from 'graphql-request';
import { jwtDecode } from 'jwt-decode';
import { getToken } from '~/utils/session.server';
import styles from '~/styles/event.module.css';
import { useEffect, useMemo } from 'react';
import UserList from '~/components/UserList';
import type { Event, Jwt, User } from '~/types';
import ResponseButtons from '~/components/ResponseButtons';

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

async function loader({
  params,
  request,
}: LoaderFunctionArgs): Promise<TypedResponse<{ event: Event['getEvent']; token: string }>> {
  const token: string | undefined = await getToken(request);

  if (!token) return redirect('/login');

  const query: string = gql`
    query GetEvent($id: ID!) {
      getEvent(id: $id) {
        id
        description
        address
        time
        public
        inviteUsers {
          id
        }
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
    const data: Event = await gRequest<Event>(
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
  const [searchParams, setSearchParams] = useSearchParams();
  const { event, token } = useLoaderData<typeof loader>();

  // store the event coordinates in the URL search params which are used
  // in the map component to update the map view
  useEffect(() => {
    const latitude: string | null = searchParams.get('lat');
    const longitude: string | null = searchParams.get('lon');
    const params = new URLSearchParams();
    params.set('lat', encodeURIComponent(event.location.coordinates[1]));
    params.set('lon', encodeURIComponent(event.location.coordinates[0]));

    if (latitude !== params.get('lat') || longitude !== params.get('lon')) {
      // prevent the URL params from being set in an infinite loop
      // only set the params if they are different from the current params
      setSearchParams(params, { preventScrollReset: true });
    }
  }, [event.location.coordinates, searchParams, setSearchParams]);

  const userId: string = useMemo(() => jwtDecode<Jwt>(token).id, [token]);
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
        <p className={styles.headerLg}>
          {event.description ? `${event.description} at` : ''} {event.address}
        </p>
        <p className={styles.headerSm}>{formatDate(event.time)}</p>
      </div>
      <div className={styles.content}>
        <UserList
          responses={event.responses}
          inviteUsers={event.inviteUsers}
          isHost={userId === event.hostId.id}
          userId={userId}
        />
      </div>
      {event.hostId.id !== userId && (
        <ResponseButtons responses={event.responses} userId={userId} eventId={event.id} />
      )}
    </div>
  );
}

async function action({
  request,
}: ActionFunctionArgs): Promise<TypedResponse<{ event: Event['getEvent'] }> | null> {
  const formData = await request.formData();
  const rsvp: FormDataEntryValue | null = formData.get('yes') ?? formData.get('no');
  const id: FormDataEntryValue | null = formData.get('eventId');
  const token: string | undefined = await getToken(request);

  const mutation: string = gql`
    mutation UpdateEventRSVP($rsvp: String!, $id: ID!) {
      updateEventRSVP(rsvp: $rsvp, id: $id) {
        id
        description
        address
        time
        public
        inviteUsers {
          id
        }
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
    const data: Event = await gRequest<Event>(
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
export type { User };
