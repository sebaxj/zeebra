import { Types } from 'mongoose';
import { UserEntity } from '../models/user.model.js';
import { EventDto, EventRSVPDto, IEvent, IEventRSVP } from '../types/event.types.js';
import UserMapper from './user.mapper.js';

export default class EventMapper {
  public static eventEntityToDto(eventEntity: IEvent): EventDto {
    const eventResponseDto: EventDto = {
      id: eventEntity._id,
      location: eventEntity.location,
      time: eventEntity.time,
      description: eventEntity.description,
      address: eventEntity.address,
      public: eventEntity.public,
    };

    if (typeof eventEntity.hostId === 'string') {
      eventResponseDto.hostId = { id: eventEntity.hostId };
    } else if (eventEntity.hostId instanceof Types.ObjectId) {
      eventResponseDto.hostId = { id: eventEntity.hostId.toString() };
    } else if ('_id' in eventEntity.hostId) {
      eventResponseDto.hostId = UserMapper.userEntityToRestrictedDto(
        eventEntity.hostId as UserEntity,
      );
    }

    if (Array.isArray(eventEntity.responses) && eventEntity.responses.length > 0) {
      eventResponseDto.responses = eventEntity.responses.map((rsvp: Partial<IEventRSVP>) => {
        return this.eventRSVPEntityToDto(rsvp as IEventRSVP);
      });
    } else {
      eventResponseDto.responses = [];
    }

    return eventResponseDto;
  }

  public static eventRSVPEntityToDto(eventRsvp: IEventRSVP): EventRSVPDto {
    const eventRsvpResponseDto: EventRSVPDto = {
      id: eventRsvp._id,
      response: eventRsvp.response,
    };

    if (typeof eventRsvp.eventId === 'string') {
      eventRsvpResponseDto.eventId = eventRsvp.eventId;
    } else if (eventRsvp.eventId instanceof Types.ObjectId) {
      eventRsvpResponseDto.eventId = eventRsvp.eventId.toString();
    }

    if (typeof eventRsvp.userId === 'string') {
      eventRsvpResponseDto.userId = { id: eventRsvp.userId };
    } else if (eventRsvp.userId instanceof Types.ObjectId) {
      eventRsvpResponseDto.userId = { id: eventRsvp.userId.toString() };
    } else if ('_id' in eventRsvp.userId) {
      eventRsvpResponseDto.userId = UserMapper.userEntityToRestrictedDto(
        eventRsvp.userId as UserEntity,
      );
    }

    return eventRsvpResponseDto;
  }
}
