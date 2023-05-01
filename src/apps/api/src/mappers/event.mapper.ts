import { Schema } from 'mongoose';
import { IEvent } from '../models/event.model';
import { IEventResponse } from '../models/eventResponse.model';

export default class EventMapper {
  /**
   * Method to map an IEvent to an EventDomain
   * @param {IEvent} event - event document
   * @returns {EventDomain} event domain object
   */
  static IEventToDomain(
    event: IEvent & {
      hostId: {
        _id: Schema.Types.ObjectId;
        firstName: string;
        lastName: string;
        username: string;
        private: boolean;
        profilePicture: string;
      };
      inviteUsers: {
        _id: Schema.Types.ObjectId;
        firstName: string;
        lastName: string;
        username: string;
        private: boolean;
        profilePicture: string;
      }[];
    },
  ): EventTypes.EventDomain {
    return {
      _id: event._id.toString(),
      type: event.type,
      hostId: {
        _id: event.hostId._id.toString(),
        firstName: event.hostId.firstName,
        lastName: event.hostId.lastName,
        username: event.hostId.username,
        private: event.hostId.private,
        profilePicture: event.hostId.profilePicture,
      },
      inviteUsers: event.inviteUsers.map(
        (inviteUser: {
          _id: Schema.Types.ObjectId;
          firstName: string;
          lastName: string;
          username: string;
          private: boolean;
          profilePicture: string;
        }) => {
          return {
            _id: inviteUser._id.toString(),
            firstName: inviteUser.firstName,
            lastName: inviteUser.lastName,
            username: inviteUser.username,
            private: inviteUser.private,
            profilePicture: inviteUser.profilePicture,
          };
        },
      ),
      inviteExtras: event.inviteExtras,
      location: event.location,
      time: event.time,
      name: event.name,
      address: event.address,
      description: event.description,
      public: event.public,
      createdAt: event.createdAt,
    };
  }

  /**
   * Method to map a CreateEventDto to an CreateEventDomain
   * @param {CreateEventDto} createEventDto
   * @returns {CreateEventDomain}
   */
  static createEventDtoToDomain(
    createEventDto: EventTypes.CreateEventDto,
  ): EventTypes.CreateEventDomain {
    return {
      type: createEventDto.type,
      hostId: createEventDto.hostId,
      inviteUsers: createEventDto.inviteUsers,
      inviteExtras: createEventDto.inviteExtras,
      location: createEventDto.location,
      time: createEventDto.time,
      name: createEventDto.name,
      address: createEventDto.address,
      description: createEventDto.description,
      public: createEventDto.public,
    };
  }

  /**
   * Method to map a EventDomain to an EventDto
   * @param {EventTypes.EventDomain} eventDomain
   * @param {EventTypes.EventResponseDomain[]} responses
   * @returns {EventTypes.EventDto}
   */
  static eventDomainToDto(
    eventDomain: EventTypes.EventDomain,
    responses: EventTypes.EventResponseDomain[],
  ): EventTypes.EventDto {
    return {
      _id: eventDomain._id,
      type: eventDomain.type,
      hostId: eventDomain.hostId,
      inviteUsers: eventDomain.inviteUsers,
      inviteExtras: eventDomain.inviteExtras,
      location: eventDomain.location,
      responses: responses.map((response: EventTypes.EventResponseDomain) =>
        this.eventResponseDomainToDto(response),
      ),
      time: eventDomain.time,
      name: eventDomain.name,
      address: eventDomain.address,
      description: eventDomain.description,
      public: eventDomain.public,
      createdAt: eventDomain.createdAt,
    };
  }

  /**
   * Method to map an IEventResponse to an EventResponseDomain
   * @param {IEventResponse} eventResponseDocument
   * @returns {EventTypes.EventResponseDomain} event response domain object
   */
  static IEventResponseToDomain(
    eventResponseDocument: IEventResponse & {
      userId: {
        _id: Schema.Types.ObjectId;
        firstName: string;
        lastName: string;
        username: string;
        private: boolean;
        profilePicture: string;
      };
    },
  ): EventTypes.EventResponseDomain {
    return {
      eventId: eventResponseDocument.eventId.toString(),
      userId: {
        _id: eventResponseDocument.userId._id.toString(),
        firstName: eventResponseDocument.userId.firstName,
        lastName: eventResponseDocument.userId.lastName,
        username: eventResponseDocument.userId.username,
        private: eventResponseDocument.userId.private,
        profilePicture: eventResponseDocument.userId.profilePicture,
      },
      userPhoneNumber: eventResponseDocument.userPhoneNumber,
      response: eventResponseDocument.response,
    };
  }

  /**
   * Method to map an EventResponseDomain to EventResponseDto
   * @param {EventTypes.EventResponseDomain} eventResponseDomain
   * @returns {EventTypes.EventResponseDto} event response dto object
   */
  static eventResponseDomainToDto(
    eventResponseDomain: EventTypes.EventResponseDomain,
  ): EventTypes.EventResponseDto {
    return {
      eventId: eventResponseDomain.eventId,
      userId: eventResponseDomain.userId,
      userPhoneNumber: eventResponseDomain.userPhoneNumber,
      response: eventResponseDomain.response,
    };
  }
}
