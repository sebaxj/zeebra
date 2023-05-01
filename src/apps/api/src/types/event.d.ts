namespace EventTypes {
  /**
   * CreateEventDomain
   */
  interface CreateEventDto {
    type: 'invite' | 'event';
    hostId: string;
    inviteUsers: string[];
    inviteExtras?: string[] | undefined;
    location: PostTypes.GeoJSONPoint;
    time?: Date | undefined;
    name: string;
    address: string;
    description: string;
    public: boolean;
  }

  /**
   * CreateEventDomain
   */
  interface CreateEventDomain extends CreateEventDto {}

  /**
   * EventResponseDomain
   */
  interface EventResponseDomain {
    eventId: string;
    userId:
      | string
      | {
          _id: string;
          firstName: string;
          lastName: string;
          username: string;
          private: boolean;
          profilePicture: string;
        };
    userPhoneNumber: string;
    response: 'yes' | 'no' | 'undecided';
  }

  /**
   * EventResponseDto
   */
  interface EventResponseDto extends EventResponseDomain {}

  /**
   * EventDomain
   */
  interface EventDomain extends CreateEventDomain {
    _id: string;
    inviteUsers: {
      _id: string;
      firstName: string;
      lastName: string;
      username: string;
      private: boolean;
      profilePicture: string;
    }[];
    hostId: {
      _id: string;
      firstName: string;
      lastName: string;
      username: string;
      private: boolean;
      profilePicture: string;
    };
    time: Date;
    createdAt: Date;
  }

  /**
   * EventDto
   */
  interface EventDto extends EventDomain {
    responses: EventResponseDto[];
  }
}
