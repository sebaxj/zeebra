import {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
  TypedResponse,
  json,
  redirect,
} from '@remix-run/node';
import { useLoaderData } from '@remix-run/react';
import { request as gRequest, gql } from 'graphql-request';
import { jwtDecode } from 'jwt-decode';
import { getToken } from '~/utils/session.server';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import UserList from '~/components/UserList';
import type { Event, IUpdateEventRSVP, Jwt } from '~/types';
import ResponseButtons from '~/components/ResponseButtons';
import { useMap } from 'react-map-gl';
import { Invite } from '~/icons';
import { set } from '~/utils/dom';

interface IGetEvent {
  getEvent: Event;
}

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

async function copyToClipboard(text: string): Promise<void> {
  if (!navigator?.clipboard) {
    throw new Error('Clipboard API not available');
  }

  await navigator.clipboard.writeText(text);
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
      `${process.env.API_URL}/graphql`,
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
  const sendInviteRef: React.RefObject<HTMLDivElement> = useRef<HTMLDivElement>(null);
  const [copyTextState, setCopyTextState] = useState<string | undefined>();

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

  /**
   * Add a touchable effect on click
   */
  const handleClickDown = useCallback(() => {
    set(sendInviteRef.current, { opacity: '0.6', 'user-select': 'none' });
  }, []);

  const handleClickUp = useCallback(() => {
    set(sendInviteRef.current, { opacity: '1', 'user-select': 'auto' });
  }, []);

  return (
    <div className="flex flex-col justify-center my-8 mx-auto">
      <div className="flex flex-col items-center justify-center mb-8">
        <p className="text-base">{header}</p>
        <p className="text-center my-1.5 text-xl">
          {event.description ? `${event.description} at` : ''} {event.address}
        </p>
        <p className="text-base">{formatDate(event.time)}</p>
      </div>
      <div
        ref={sendInviteRef}
        className="inline-flex gap-2 items-center ml-2 mb-4"
        onMouseDown={handleClickDown}
        onTouchStart={handleClickDown}
        onMouseUp={handleClickUp}
        onTouchEnd={handleClickUp}
        onClick={() => {
          copyToClipboard(`${window.location.origin}/event/${event.id}`)
            .then(() => setCopyTextState('success'))
            .catch(() => setCopyTextState('failure'))
            .finally(() => {
              setTimeout(() => setCopyTextState(undefined), 10000);
            });
        }}
      >
        <Invite color={copyTextState === 'success' ? '#5FC999' : '#909090'} size={16} />
        {!copyTextState && <span className="text-dark-gray ">Click to Copy the Invite Link</span>}
        {copyTextState === 'failure' && (
          <span className="text-dark-gray ">https://zeebra.app/event/{event.id}</span>
        )}
        {copyTextState === 'success' && <span className="text-green">Copied!</span>}
      </div>
      <div className="mb-8 mx-2">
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
        responses {
          id
          userId {
            id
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
    const data: IUpdateEventRSVP = await gRequest<IUpdateEventRSVP>(
      `${process.env.API_URL}/graphql`,
      mutation,
      {
        rsvp,
        id,
      },
      { authorization: `Bearer ${token}` },
    );
    return json({ event: data.updateEventRSVP });
  } catch (err: unknown) {
    return null;
  }
}

const meta: MetaFunction<typeof loader> = ({ data }) => {
  if (!data?.event) {
    return [];
  }

  let title: string = '';

  if (data.event.public) {
    title += data.event.hostId.firstName;
  } else {
    title += 'Someone';
  }
  title += ' invited you to ';
  if (data.event.description) {
    title += `${data.event.description} at `;
  }
  title += data.event.address;

  return [
    {
      property: 'og:title',
      content: title,
    },
    {
      property: 'og:image',
      content: `https://api.mapbox.com/styles/v1/mapbox/dark-v11/static/pin-s+555555(${data?.event.location.coordinates[0]},${data?.event.location.coordinates[1]})/${data?.event.location.coordinates[0]},${data?.event.location.coordinates[1]},14,0/300x200?access_token=pk.eyJ1Ijoic2ViYXhqIiwiYSI6ImNsZDFjb2NnZTM0eWgzbm4yanh3cDVjZXcifQ.jbAH6KBbV_xNKzm-QK2dCA`,
    },
  ];
};

export { action, loader, meta };
