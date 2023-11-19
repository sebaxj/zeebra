import { createUnionType, Field, InputType, ObjectType } from 'type-graphql';
import { UserEntity } from '../models/user.model';

@InputType()
class CreateNewUserDto implements Partial<UserEntity> {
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
class UpdateUserRequestDto implements Partial<UserEntity> {
  @Field({ nullable: true })
  public username?: string;

  @Field({ nullable: true })
  public firstName?: string;

  @Field({ nullable: true })
  public lastName?: string;
}

@ObjectType()
class UserResponseFullDto implements Omit<UserEntity, 'password'> {
  @Field()
  public id: string;

  @Field()
  public username: string;

  @Field()
  public profilePicture: string;

  @Field()
  public firstName: string;

  @Field()
  public lastName: string;

  @Field()
  public private: boolean;

  @Field()
  public phoneCountryCode: string;

  @Field()
  public phoneNumber: string;

  @Field()
  public onesignalId: string;

  @Field({ nullable: true })
  public token?: string;
}

@ObjectType()
class UserResponseRestrictedDto
  implements
    Omit<UserResponseFullDto, 'phoneCountryCode' | 'phoneNumber' | 'onesignalId' | 'token'>
{
  @Field()
  public id: string;

  @Field()
  public username: string;

  @Field()
  public profilePicture: string;

  @Field()
  public firstName: string;

  @Field()
  public lastName: string;

  @Field()
  public private: boolean;
}

const UserResponseDto = createUnionType({
  name: 'UserResponseDto',
  types: () => [UserResponseFullDto, UserResponseRestrictedDto] as const,
});

class UserQuery implements Partial<UserEntity> {}

export {
  CreateNewUserDto,
  UserResponseFullDto,
  UserResponseRestrictedDto,
  UserResponseDto,
  UserQuery,
  UpdateUserRequestDto,
};
