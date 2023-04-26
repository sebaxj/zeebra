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
   * EventDomain
   */
  interface EventDomain extends CreateEventDomain {
    _id: string;
    inviteExtras: string[];
    time: Date;
    createdAt: Date;
  }

  /**
   * EventDto
   */
  interface EventDto extends EventDomain {}
}
