import { IReportedUser } from '../models/reportedUser.model';
import { IUser } from '../models/user.model';
import { IUserRelationship } from '../models/userRelationship.model';

export class UserMapper {
  /**
   * Private helper method to delete null or undefined values in an object
   * @param {object} obj - the object to delete null or undefined values from
   * @returns {object} - the object with null or undefined values deleted
   */
  private deleteNullUndefinedValues(obj: object): object {
    Object.keys(obj).forEach((key: string) => {
      obj[key as keyof typeof obj] ? {} : delete obj[key as keyof typeof obj];
    });
    return obj;
  }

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
      private: userDto.private || true,
      phoneCountryCode: userDto.phoneCountryCode as string,
      phoneNumber: userDto.phoneNumber as string,
    };
  }

  /**
   * Map from UserRequestDto to UserRequestDomain
   */
  public userRequestDtoToDomain(userDto: UserTypes.UserRequestDto): UserTypes.UserRequestDomain {
    return this.deleteNullUndefinedValues(userDto);
  }

  /**
   * Map from UpdateUserRequestDto to UpdateUserRequestDomain
   */
  public updateUserRequestDtoToDomain(
    updateUserRequestDto: UserTypes.UpdateUserRequestDto,
  ): UserTypes.UpdateUserRequestDomain {
    return this.deleteNullUndefinedValues(updateUserRequestDto);
  }

  /**
   * Map from IUser to UserEntity
   */
  public IUserToEntity(userDocument: IUser): UserTypes.UserEntity {
    return {
      _id: userDocument._id.toString(),
      profilePicture: userDocument.profilePicture as string,
      username: userDocument.username as string,
      email: userDocument.email as string,
      password: userDocument.password as string,
      firstName: userDocument.firstName as string,
      lastName: userDocument.lastName as string,
      location: userDocument.location as string,
      private: userDocument.private as boolean,
      verified: userDocument.verified as boolean,
      confirmed: userDocument.confirmed as boolean,
      phoneCountryCode: userDocument.phoneCountryCode as string,
      phoneNumber: userDocument.phoneNumber as string,
      previousUsernames: userDocument.previousUsernames as string[],
      createdAt: userDocument.createdAt as Date,
      updatedAt: userDocument.updatedAt as Date,
    };
  }

  /**
   * Map from UserEntity to UserResponseDomain
   */
  public userEntityToDomain(userEntity: IUser): UserTypes.UserResponseDomain {
    return {
      _id: userEntity._id.toString(),
      profilePicture: userEntity.profilePicture as string,
      username: userEntity.username as string,
      email: userEntity.email as string,
      password: userEntity.password as string,
      firstName: userEntity.firstName as string,
      lastName: userEntity.lastName as string,
      location: userEntity.location as string,
      private: userEntity.private as boolean,
      verified: userEntity.verified as boolean,
      confirmed: userEntity.confirmed as boolean,
      phoneCountryCode: userEntity.phoneCountryCode as string,
      phoneNumber: userEntity.phoneNumber as string,
      previousUsernames: userEntity.previousUsernames as string[],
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

  /**
   * Map from UserPasswordResetRequestDto to UserPasswordResetRequestDomain
   */
  public userPasswordResetRequestDtoToDomain(
    userPasswordResetRequestDto: UserTypes.UserPasswordResetRequestDto,
  ): UserTypes.UserPasswordResetRequestDomain {
    return {
      _id: userPasswordResetRequestDto._id,
      password: userPasswordResetRequestDto.password,
      token: userPasswordResetRequestDto.token,
    };
  }

  /**
   * Map from FollowUserRequestDto to FollowUserRequestDomain
   */
  public followUserRequestDtoToDomain(
    followUserRequestDto: UserTypes.FollowUserRequestDto,
  ): UserTypes.FollowUserRequestDomain {
    return {
      _id: followUserRequestDto._id,
      followUsername: followUserRequestDto.followUsername,
    };
  }

  /**
   * Map from IUserRelationship to UserRelationshipResponseDomain
   */
  public userRelationshipEntityToDomain(
    userRelationshipEntity: IUserRelationship,
  ): UserTypes.UserRelationshipResponseDomain {
    return {
      primaryUserId: userRelationshipEntity.primaryUserId.toString(),
      secondaryUserId: userRelationshipEntity.secondaryUserId.toString(),
      pending: userRelationshipEntity.pending as boolean,
      following: userRelationshipEntity.following as boolean,
      blocked: userRelationshipEntity.blocked as boolean,
    };
  }

  /**
   * Map from UserRelationshipResponseDomain to UserRelationshipResponseDto
   */
  public userRelationshipResponseDomainToDto(
    userRelationshipResponseDomain: UserTypes.UserRelationshipResponseDomain,
  ): UserTypes.UserRelationshipResponseDto {
    return {
      primaryUserId: userRelationshipResponseDomain.primaryUserId,
      secondaryUserId: userRelationshipResponseDomain.secondaryUserId,
      pending: userRelationshipResponseDomain.pending,
      following: userRelationshipResponseDomain.following,
      blocked: userRelationshipResponseDomain.blocked,
    };
  }

  /**
   * Map from blockUserRequestDto to blockUserRequestDomain
   */
  public blockUserRequestDtoToDomain(
    blockUserRequestDto: UserTypes.BlockUserRequestDto,
  ): UserTypes.BlockUserRequestDomain {
    return {
      _id: blockUserRequestDto._id,
      blockUsername: blockUserRequestDto.blockUsername,
    };
  }

  /**
   * Map from ReportUserResponseDomain to ReportUserResponseDto
   */
  public reportUserResponseDomainToDto(
    reportUserResponseDomain: UserTypes.ReportUserResponseDomain,
  ): UserTypes.ReportUserResponseDto {
    return {
      userId: reportUserResponseDomain.userId,
      reportedById: reportUserResponseDomain.reportedById,
    };
  }

  /**
   * Map from ReportUserRequestDto to ReportUserRequestDomain
   */
  public reportUserRequestDtoToDomain(
    reportUserRequestDto: UserTypes.ReportUserRequestDto,
  ): UserTypes.ReportUserRequestDomain {
    return {
      username: reportUserRequestDto.username,
      reportedById: reportUserRequestDto.reportedById,
      userId: '',
    };
  }

  /**
   * Map from IReportedUser to ReportUserResponseDomain
   */
  public reportedUserDocumentToDomain(reportedUserDocument: IReportedUser): UserTypes.ReportUserResponseDomain {
    return {
      _id: reportedUserDocument._id.toString(),
      userId: reportedUserDocument.userId.toString(),
      reportedById: reportedUserDocument.reportedById.toString(),
    };
  }
}
