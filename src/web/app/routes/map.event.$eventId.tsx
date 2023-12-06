import { LoaderFunctionArgs } from '@remix-run/node';
import { useLoaderData } from '@remix-run/react';
import { request as gRequest, gql } from 'graphql-request';
import { getToken } from '~/utils/session.server';

interface User {
  id: string;
  username: string;
}

interface GeoJSON {
  type: string;
  coordinates: number[];
}

interface Event {
  getEvent: {
    id: string;
    hostId: Partial<User>;
    inviteUsers: Partial<User>[];
    location: GeoJSON;
    time: Date;
    description: string;
    address: string;
    public: boolean;
  };
}

export async function loader({ params, request }: LoaderFunctionArgs): Promise<Event['getEvent']> {
  const token: string | undefined = await getToken(request);

  const query: string = gql`
    query GetEvent($id: ID!) {
      getEvent(id: $id) {
        id
        description
        hostId {
          id
          username
        }
      }
    }
  `;

  const data: Event = await gRequest<Event>(
    'http://localhost:8080/graphql',
    query,
    { id: params.eventId },
    { authorization: `Bearer ${token}` },
  );
  return data.getEvent;
}

export default function EventRoute(): JSX.Element {
  const data = useLoaderData<typeof loader>();

  return (
    <>
      <h1>Event</h1>
      <p>id: {data.id}</p>
      <p>description: {data.description}</p>
      <p>Host id: {data.hostId.id}</p>
      <p>Host username: {data.hostId.username}</p>
    </>
  );
}
