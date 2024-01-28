import { JwtHeader } from 'jwt-decode';

interface User {
  id: string;
  username: string;
  profilePicture: string;
  firstName: string;
  lastName: string;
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
    responses: {
      id: string;
      userId: User;
      response: string;
    }[];
  };
}

interface Jwt extends JwtHeader {
  id: string;
}

export type { User, Event, Jwt };
