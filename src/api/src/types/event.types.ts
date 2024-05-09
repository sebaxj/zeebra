import { Types } from 'mongoose';
import { Field, GraphQLISODateTime, InputType, ObjectType } from 'type-graphql';
import { UserRestrictedDto } from './user.types';
import type { IUser } from './user.types';

/**
 * GeoJSON interface
 * @type {string} type
 * @type {[number, number]} coordinates in the form [longitude, latitude]
 */
interface IGeoJSON {
  type: string;
  coordinates: [number, number];
}

@ObjectType()
class GeoJSON implements IGeoJSON {
  @Field()
  public type: string;

  @Field((type) => [Number])
  public coordinates: [number, number];
}

@InputType()
class GeoJSONInput implements IGeoJSON {
  @Field()
  public type: string;

  @Field((type) => [Number])
  public coordinates: [number, number];
}

interface IEvent {
  _id: string;
  id: string;
  hostId: Types.ObjectId | string | Partial<IUser>;
  inviteUsers: Types.ObjectId[] | string[] | Partial<IUser>[];
  location: GeoJSON;
  time: Date;
  description: string;
  address: string;
  public: boolean;
}

interface IEventRSVP {
  _id: string;
  id: string;
  eventId: Types.ObjectId | string;
  userId: Types.ObjectId | string | Partial<IUser>;
  response: string;
}

@InputType()
class CreateEventDto implements Partial<IEvent> {
  @Field((type) => GeoJSONInput)
  public location: GeoJSONInput;

  @Field({ nullable: true })
  public time?: Date;

  @Field({ nullable: true })
  public description?: string;

  @Field((type) => [String], { nullable: true })
  public inviteUsers?: string[];

  @Field()
  public address: string;

  @Field()
  public public: boolean;
}

@ObjectType()
class EventRSVPDto implements Partial<IEventRSVP> {
  @Field()
  public id: string;

  @Field({ nullable: true })
  public eventId?: string;

  @Field((type) => UserRestrictedDto, { nullable: true })
  public userId?: UserRestrictedDto;

  @Field({ nullable: true })
  public response?: string;
}

@ObjectType()
class EventDto implements Partial<IEvent> {
  @Field()
  public id: string;

  @Field((type) => UserRestrictedDto, { nullable: true })
  public hostId?: UserRestrictedDto;

  @Field((type) => [UserRestrictedDto], { nullable: true })
  public inviteUsers?: UserRestrictedDto[];

  @Field((type) => GeoJSON, { nullable: true })
  public location?: GeoJSON;

  @Field((type) => GraphQLISODateTime, { nullable: true })
  public time?: Date;

  @Field({ nullable: true })
  public description?: string;

  @Field({ nullable: true })
  public address?: string;

  @Field({ nullable: true })
  public public?: boolean;

  @Field((type) => [EventRSVPDto], { nullable: true, simple: true })
  public responses?: EventRSVPDto[];
}

class CreateEventDomain extends CreateEventDto {
  public hostId: string;
}

export { GeoJSON, CreateEventDto, CreateEventDomain, EventDto, EventRSVPDto };
export type { IEvent, IEventRSVP };
