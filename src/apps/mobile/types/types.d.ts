interface Feature {
  type: string;
  properties: {
    place_id: number;
    osm_id: number;
    osm_type: string;
    display_name: string;
    place_rank: number;
    category: string;
    type: string;
    importance: number;
    icon: string;
    address: {
      amenity: string;
      house_number: string;
      road: string;
      village: string;
      county: string;
      state: string;
      'ISO3166-2-lvl4': string;
      postcode: string;
      country: string;
      country_code: string;
    };
    namedetails: {
      name: string;
      'name:en': string;
      alt_name: string;
      old_name: string;
    };
  };
  bbox: number[];
  geometry: {
    type: string;
    coordinates: number[];
  };
}

interface Jwt {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  iat: number;
  exp: number;
}

interface GeoJSONPoint {
  type: 'Point';
  coordinates: [number, number];
}

interface FeatureCollection {
  type: 'FeatureCollection';
  licence: string;
  features: Feature[];
}

interface User {
  _id: string;
  profilePicture: string;
  username: string;
  firstName: string;
  lastName: string;
  private: boolean;
  verified: boolean;
}

interface FullUser extends User {
  phoneNumber: string;
  phoneCountryCode: string;
}

interface Post {
  _id: string;
  mediaKey: string;
  owner: string;
  caption: string;
  location: GeoJSONPoint;
  properties: {
    name: string;
  };
  tags: string[];
  taggedUsers: string[];
  numberOfLikes: number;
}

interface PopulatedPost extends Omit<Post, 'owner'> {
  owner: User;
}

interface PopulatedFollowerUserRelationship {
  primaryUserId: User;
  secondaryUserId: string;
  pending: false;
  following: true;
  blocked: false;
}

interface PopulatedFollowingUserRelationship {
  primaryUserId: string;
  secondaryUserId: User;
  pending: false;
  following: true;
  blocked: false;
}

interface ApiResponse {
  data: any;
  error: any;
  meta: any;
}

interface EventInvite {
  type: 'invite' | 'event';
  inviteUsers: string[];
  inviteExtras?: string[] | undefined;
  location: GeoJSONPoint;
  time?: Date | undefined;
  name: string;
  address: string;
  description: string;
  public: boolean;
}

interface EventDomain {
  _id: string;
  type: 'invite' | 'event';
  hostId: {
    _id: string;
    firstName: string;
    lastName: string;
    username: string;
    private: boolean;
    profilePicture: string;
  };
  inviteUsers: {
    _id: string;
    firstName: string;
    lastName: string;
    username: string;
    private: boolean;
    profilePicture: string;
  }[];
  responses: {
    _id: string;
    eventId: string;
    userId: {
      _id: string;
      firstName: string;
      lastName: string;
      username: string;
      private: boolean;
      profilePicture: string;
    };
    userPhoneNumber: string;
    response: 'yes' | 'no' | 'undecided';
  }[];
  inviteExtras: string[];
  location: GeoJSONPoint;
  time: string;
  name: string;
  address: string;
  description: string;
  public: boolean;
  createdAt: string;
}

namespace NavigationTypes {
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions
  type AuthenticationStackParamList = {
    Login: undefined;
    SmsCodeScreen: undefined;
    ForgotPassword: undefined;
    ResetPassword: undefined;
    Registration: undefined;
  };

  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions
  type MapStackParamList = {
    Map: { user?: User; postsFromSearch?: PopulatedPost[]; eventType?: string; eventId?: string };
    Search: { location?: [number, number] };
    Profile: {
      user: User;
      posts: PopulatedPost[];
      setFocusedPost?: (config: MapboxGL.CameraStop | MapboxGL.CameraStops) => void;
      disableCloseButton?: boolean;
      onSwipeDown?: () => void;
      flatlistRef?: React.RefObject<FlatList<PopulatedPost>>;
      onRefresh: () => void;
    };
    Notifications: undefined;
    PostsModal: {
      populatedPosts: PopulatedPost[];
      setFocusedPost?: (config: MapboxGL.CameraStop | MapboxGL.CameraStops) => void;
      onSwipeDown: () => void;
      onRefresh: () => void;
    };
    Settings: { data: User };
    AddFriends: undefined;
  };

  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions
  type InviteStackParamList = {
    Invite: undefined;
    InviteConfirm: {
      inviteUsers: User[];
      location: GeoJSONPoint;
      time?: Date | undefined;
      name: string;
      address: string;
    };
  };

  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions
  type ProfileStackParamList = {
    MyProfile: undefined;
    Settings: { data: User };
  };

  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions
  type CameraStackParamList = {
    Camera: undefined;
    CreatePost: {
      data: {
        width: number;
        height: number;
        uri: string;
        base64?: string;
        exif?: { [name: string]: any };
        pictureOrientation?: number;
        deviceOrientation?: number;
      };
    };
  };
}
