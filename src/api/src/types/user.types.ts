import { Types } from 'mongoose';
import { createUnionType, Field, InputType, ObjectType } from 'type-graphql';

interface IUser {
  _id: string;
  id: string;
  username: string;
  password: string;
  firstName: string;
  lastName: string;
  private: boolean;
  phoneCountryCode: string;
  profilePicture: string;
  phoneNumber: string;
  onesignalId: string;
  token: string;
}

interface IReportedUser {
  _id: string;
  id: string;
  userId: Types.ObjectId | string;
  reportedByUserId: Types.ObjectId | string;
}

interface IUserRelationship {
  _id: string;
  id: string;
  primaryUserId: Types.ObjectId | string | Partial<IUser>;
  secondaryUserId: Types.ObjectId | string | Partial<IUser>;
  following: boolean;
  blocked: boolean;
}

@InputType()
class CreateNewUserDto implements Partial<IUser> {
  @Field()
  public username: string;

  @Field()
  public password: string;

  @Field()
  public firstName: string;

  @Field()
  public lastName: string;

  @Field()
  public phoneCountryCode: string;

  @Field()
  public phoneNumber: string;
}

@InputType()
class UpdateUserRequestDto implements Partial<IUser> {
  @Field({ nullable: true })
  public username?: string;

  @Field({ nullable: true })
  public firstName?: string;

  @Field({ nullable: true })
  public lastName?: string;
}

@ObjectType()
class UserFullDto implements Partial<IUser> {
  @Field()
  public id: string;

  @Field({ nullable: true })
  public username?: string;

  @Field({ nullable: true })
  public profilePicture?: string;

  @Field({ nullable: true })
  public firstName?: string;

  @Field({ nullable: true })
  public lastName?: string;

  @Field({ nullable: true })
  public private?: boolean;

  @Field({ nullable: true })
  public phoneCountryCode?: string;

  @Field({ nullable: true })
  public phoneNumber?: string;

  @Field({ nullable: true })
  public onesignalId?: string;

  @Field({ nullable: true })
  public token?: string;
}

@ObjectType()
class UserRestrictedDto implements Partial<IUser> {
  @Field()
  public id: string;

  @Field({ nullable: true })
  public username?: string;

  @Field({ nullable: true })
  public profilePicture?: string;

  @Field({ nullable: true })
  public firstName?: string;

  @Field({ nullable: true })
  public lastName?: string;

  @Field({ nullable: true })
  public private?: boolean;
}

@ObjectType()
class UserRelationshipDto implements Partial<IUserRelationship> {
  @Field()
  public id: string;

  @Field((type) => UserRestrictedDto, { nullable: true })
  public primaryUserId?: UserRestrictedDto;

  @Field((type) => UserRestrictedDto, { nullable: true })
  public secondaryUserId?: UserRestrictedDto;

  @Field({ nullable: true })
  public following?: boolean;

  @Field({ nullable: true })
  public blocked?: boolean;
}

@ObjectType()
class ReportedUserDto implements Partial<IReportedUser> {
  @Field()
  public id: string;

  @Field({ nullable: true })
  public userId?: string;

  @Field({ nullable: true })
  public reportedByUserId?: string;
}

const UserDto = createUnionType({
  name: 'UserResponseDto',
  types: () => [UserFullDto, UserRestrictedDto] as const,
});

class UserQuery implements Partial<UserRestrictedDto> {}

export {
  CreateNewUserDto,
  UserFullDto,
  UserRestrictedDto,
  UserDto,
  UserQuery,
  UpdateUserRequestDto,
  UserRelationshipDto,
  ReportedUserDto,
};

export type { IUser, IReportedUser, IUserRelationship };
