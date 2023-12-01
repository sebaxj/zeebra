import { LoaderFunctionArgs } from '@remix-run/node';
import { useLoaderData } from '@remix-run/react';
import { GraphQLClient, gql } from 'graphql-request';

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

const endpoint: string = `http://localhost:8080/graphql`;
const graphQLClient = new GraphQLClient(endpoint, {
  headers: {
    authorization: `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY1NjgwMjQxZTA0YzcwMzdhYjJhMTIxNiIsInVzZXJuYW1lIjoic2ViYXN0aWFuIiwiZmlyc3ROYW1lIjoiU2ViYXN0aWFuIiwibGFzdE5hbWUiOiJKYW1lcyIsImlhdCI6MTcwMTMyMzk5MCwiZXhwIjoxNzA2NTA3OTkwfQ.hvJavCbBidpz3jNwrp_1Xigp2LQmULe3U0qCXBlZN0A`,
  },
});

export async function loader({ params }: LoaderFunctionArgs) {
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

  const data: Event = await graphQLClient.request<Event>(query, { id: params.eventId });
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
