import { IUser } from '../models/user.model';

export class UserMapper {
  /**
   * Map from CreateNewUserDto to CreateNewUserDomain
   */
  public createNewUserDtoToDomain(userDto: UserTypes.CreateNewUserDto): UserTypes.CreateNewUserDomain {
    return {
      username: userDto.username,
      password: userDto.password,
      email: userDto.email,
      firstName: userDto.firstName,
      lastName: userDto.lastName,
      private: userDto.private || null,
    };
  }

  /**
   * Map from UserRequestDto to UserRequestDomain
   */
  public userRequestDtoToDomain(userDto: UserTypes.UserRequestDto): UserTypes.UserRequestDomain {
    return {
      _id: userDto._id || null,
      username: userDto.username || null,
      password: userDto.password || null,
    };
  }

  /**
   * Map from IUser to UserEntity
   */
  public IUserToEntity(userDocument: IUser): UserTypes.UserEntity {
    return {
      _id: userDocument._id.toString(),
      profilePicture: userDocument.profilePicture || null,
      username: userDocument.username || null,
      email: userDocument.email || null,
      password: userDocument.password || null,
      firstName: userDocument.firstName || null,
      lastName: userDocument.lastName || null,
      location: userDocument.location || null,
      private: userDocument.private || null,
      verified: userDocument.verified || null,
      confirmed: userDocument.confirmed || null,
      phoneCountryCode: userDocument.phoneCountryCode || null,
      phoneNumber: userDocument.phoneNumber || null,
      previousUsernames: userDocument.previousUsernames || null,
      createdAt: userDocument.createdAt || null,
      updatedAt: userDocument.updatedAt || null,
    };
  }

  /**
   * Map from UserEntity to UserResponseDomain
   */
  public userEntityToDomain(userEntity: IUser): UserTypes.UserResponseDomain {
    return {
      _id: userEntity._id.toString(),
      profilePicture: userEntity.profilePicture || null,
      username: userEntity.username || null,
      email: userEntity.email || null,
      password: userEntity.password || null,
      firstName: userEntity.firstName || null,
      lastName: userEntity.lastName || null,
      location: userEntity.location || null,
      private: userEntity.private || null,
      verified: userEntity.verified || null,
      confirmed: userEntity.confirmed || null,
      phoneCountryCode: userEntity.phoneCountryCode || null,
      phoneNumber: userEntity.phoneNumber || null,
      previousUsernames: userEntity.previousUsernames || null,
    };
  }

  /**
   * Map from UserResponseDomain to UserResponseRestrictedDto
   */
  public UserResponseDomainToRestrictedDto(
    userDomain: UserTypes.UserResponseDomain,
  ): UserTypes.UserResponseRestrictedDto {
    return {
      _id: userDomain._id,
      profilePicture: userDomain.profilePicture,
      username: userDomain.username,
      firstName: userDomain.firstName,
      lastName: userDomain.lastName,
      private: userDomain.private,
      verified: userDomain.verified,
    };
  }

  /**
   * Map from UserResponseDomain to UserResponseFullDto
   */
  public UserResponseDomainToFullDto(userDomain: UserTypes.UserResponseDomain): UserTypes.UserResponseFullDto {
    return {
      _id: userDomain._id,
      profilePicture: userDomain.profilePicture,
      username: userDomain.username,
      firstName: userDomain.firstName,
      lastName: userDomain.lastName,
      private: userDomain.private,
      verified: userDomain.verified,
      location: userDomain.location,
      email: userDomain.email,
      confirmed: userDomain.confirmed,
      phoneCountryCode: userDomain.phoneCountryCode,
      phoneNumber: userDomain.phoneNumber,
      previousUsernames: userDomain.previousUsernames,
    };
  }
}
