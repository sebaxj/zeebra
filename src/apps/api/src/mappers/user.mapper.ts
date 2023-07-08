import { IReportedUser } from '../models/reportedUser.model';
import { IUser } from '../models/user.model';
import { IUserRelationship } from '../models/userRelationship.model';
import { IWaitlistUser } from '../models/waitlistUser.model';

export default class UserMapper {
  /**
   * Private helper method to delete null or undefined values in an object
   * @param {object} obj - the object to delete null or undefined values from
   * @returns {object} - the object with null or undefined values deleted
   */
  static deleteNullUndefinedValues(obj): typeof obj {
    Object.keys(obj).forEach((key: string) => {
      obj[key as keyof typeof obj] != null ? {} : delete obj[key as keyof typeof obj];
    });
    return obj;
  }

  private deleteNullUndefinedValues(obj): typeof obj {
    Object.keys(obj).forEach((key: string) => {
      obj[key as keyof typeof obj] != null ? {} : delete obj[key as keyof typeof obj];
    });
    return obj;
  }

  /**
   * Map UserTypes.PhoneVerificationRequestDto to a domain object]
   */
  static phoneVerificationRequestDtoToDomain(
    phoneVerificationRequestDto: UserTypes.PhoneVerificationRequestDto,
  ) {
    return this.deleteNullUndefinedValues({
      phoneNumber: phoneVerificationRequestDto.phoneNumber,
      phoneCountryCode: phoneVerificationRequestDto.phoneCountryCode,
    });
  }

  /**
   * Map UserTypes.PhoneVerificationRequestDto to a domain object]
   */
  static phoneCodeVerificationRequestDtoToDomain(
    phoneCodeVerificationRequestDto: UserTypes.PhoneCodeVerificationRequestDto,
  ) {
    return this.deleteNullUndefinedValues({
      phoneNumber: phoneCodeVerificationRequestDto.phoneNumber,
      phoneCountryCode: phoneCodeVerificationRequestDto.phoneCountryCode,
      code: phoneCodeVerificationRequestDto.code,
    });
  }

  /**
   * Map to a GoogleUserDomain
   */
  public googleUserDtoToDomain(googleUserDto: object): UserTypes.GoogleUserDomain {
    return {
      id: googleUserDto['id'],
      email: googleUserDto['email'],
      verifiedEmail: googleUserDto['verified_email'],
      firstName: googleUserDto['given_name'],
      lastName: googleUserDto['family_name'],
    };
  }

  /**
   * Map from IUserRelationship to PopulatedFollowerRelationshipResponseDomain
   */
  public IUserRelationshipToFollowerRelationshipResponseDomain(
    userRelationshipDocument: IUserRelationship,
  ): UserTypes.PopulatedFollowerRelationshipResponseDomain {
    return {
      primaryUserId: {
        _id: (userRelationshipDocument.primaryUserId as any)._id.toString(),
        profilePicture: (userRelationshipDocument.primaryUserId as any).profilePicture,
        username: (userRelationshipDocument.primaryUserId as any).username,
        firstName: (userRelationshipDocument.primaryUserId as any).firstName,
        lastName: (userRelationshipDocument.primaryUserId as any).lastName,
        private: (userRelationshipDocument.primaryUserId as any).private,
        verified: (userRelationshipDocument.primaryUserId as any).verified,
      },
      secondaryUserId: userRelationshipDocument.secondaryUserId.toString(),
      pending: userRelationshipDocument.pending as boolean,
      following: userRelationshipDocument.following as boolean,
      blocked: userRelationshipDocument.blocked as boolean,
    };
  }

  /**
   * Map from PopulatedFollowerRelationshipResponseDomain to PopulatedFollowerRelationshipResponseDto
   */
  public populatedFollowerRelationshipResponseDomainToDto(
    populatedFollowerRelationshipDomain: UserTypes.PopulatedFollowerRelationshipResponseDomain,
  ): UserTypes.PopulatedFollowerRelationshipResponseDto {
    return {
      primaryUserId: populatedFollowerRelationshipDomain.primaryUserId,
      secondaryUserId: populatedFollowerRelationshipDomain.secondaryUserId,
      pending: populatedFollowerRelationshipDomain.pending,
      following: populatedFollowerRelationshipDomain.following,
      blocked: populatedFollowerRelationshipDomain.blocked,
    };
  }

  /**
   * Map from IUserRelationship to PopulatedFollowingRelationshipResponseDomain
   */
  public IUserRelationshipToFollowingRelationshipResponseDomain(
    userRelationshipDocument: IUserRelationship,
  ): UserTypes.PopulatedFollowingRelationshipResponseDomain {
    return {
      primaryUserId: userRelationshipDocument.primaryUserId.toString(),
      secondaryUserId: {
        _id: (userRelationshipDocument.secondaryUserId as any)._id.toString(),
        profilePicture: (userRelationshipDocument.secondaryUserId as any).profilePicture,
        username: (userRelationshipDocument.secondaryUserId as any).username,
        firstName: (userRelationshipDocument.secondaryUserId as any).firstName,
        lastName: (userRelationshipDocument.secondaryUserId as any).lastName,
        private: (userRelationshipDocument.secondaryUserId as any).private,
        verified: (userRelationshipDocument.secondaryUserId as any).verified,
      },
      pending: userRelationshipDocument.pending as boolean,
      following: userRelationshipDocument.following as boolean,
      blocked: userRelationshipDocument.blocked as boolean,
    };
  }

  /**
   * Map from PopulatedFollowingRelationshipResponseDomain to PopulatedFollowerRelationshipResponseDto
   */
  public populatedFollowingRelationshipResponseDomainToDto(
    populatedFollowerRelationshipDomain: UserTypes.PopulatedFollowingRelationshipResponseDomain,
  ): UserTypes.PopulatedFollowingRelationshipResponseDto {
    return {
      primaryUserId: populatedFollowerRelationshipDomain.primaryUserId,
      secondaryUserId: populatedFollowerRelationshipDomain.secondaryUserId,
      pending: populatedFollowerRelationshipDomain.pending,
      following: populatedFollowerRelationshipDomain.following,
      blocked: populatedFollowerRelationshipDomain.blocked,
    };
  }

  /**
   * Map from CreateWaitlistUserDto to CreateWaitlistUserDomain
   */
  public createWaitlistUserDtoToDomain(
    createWaitlistUserDto: UserTypes.CreateWaitlistUserDto,
  ): UserTypes.CreateWaitlistUserDomain {
    return createWaitlistUserDto;
  }

  /**
   * Map from IWaitlistUser to WaitlistUserResponseDomain
   */
  public IWaitlistUserToDomain(
    waitlistUserDocument: IWaitlistUser,
  ): UserTypes.WaitlistUserResponseDomain {
    return {
      _id: waitlistUserDocument._id.toString(),
      email: waitlistUserDocument.email,
      firstName: waitlistUserDocument.firstName,
      lastName: waitlistUserDocument.lastName,
      createdAt: waitlistUserDocument.createdAt as Date,
      updatedAt: waitlistUserDocument.updatedAt as Date,
    };
  }

  /**
   * Map from WaitlistUserResponseDomain to WaitlistUserResponseDto
   */
  public waitlistUserResponseDomainToDto(
    waitlistUserDomain: UserTypes.WaitlistUserResponseDomain,
  ): UserTypes.WaitlistUserResponseDto {
    return {
      email: waitlistUserDomain.email,
      firstName: waitlistUserDomain.firstName,
      lastName: waitlistUserDomain.lastName,
    };
  }

  /**
   * Map from CreateNewUserDto to CreateNewUserDomain
   */
  static createNewUserDtoToDomain(
    userDto: UserTypes.CreateNewUserDto,
  ): UserTypes.CreateNewUserDomain {
    const userDomain: UserTypes.CreateNewUserDomain = {
      username: userDto.username,
      password: userDto.password,
      firstName: userDto.firstName,
      lastName: userDto.lastName,
      email: userDto.email,
      phoneCountryCode: userDto.phoneCountryCode,
      phoneNumber: userDto.phoneNumber,
    };

    return this.deleteNullUndefinedValues(userDomain);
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
      private: userDocument.private as boolean,
      verified: userDocument.verified as boolean,
      phoneCountryCode: userDocument.phoneCountryCode as string,
      phoneNumber: userDocument.phoneNumber as string,
      onesignalId: userDocument.onesignalId as string,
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
      private: userEntity.private as boolean,
      verified: userEntity.verified as boolean,
      phoneCountryCode: userEntity.phoneCountryCode as string,
      phoneNumber: userEntity.phoneNumber as string,
      onesignalId: userEntity.onesignalId as string,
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
      onesignalId: userDomain.onesignalId,
    };
  }

  /**
   * Map from UserResponseDomain to UserResponseFullDto
   */
  public UserResponseDomainToFullDto(
    userDomain: UserTypes.UserResponseDomain,
  ): UserTypes.UserResponseFullDto {
    return {
      _id: userDomain._id,
      profilePicture: userDomain.profilePicture,
      username: userDomain.username,
      firstName: userDomain.firstName,
      lastName: userDomain.lastName,
      private: userDomain.private,
      verified: userDomain.verified,
      email: userDomain.email,
      phoneCountryCode: userDomain.phoneCountryCode,
      phoneNumber: userDomain.phoneNumber,
      onesignalId: userDomain.onesignalId,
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
  public reportedUserDocumentToDomain(
    reportedUserDocument: IReportedUser,
  ): UserTypes.ReportUserResponseDomain {
    return {
      _id: reportedUserDocument._id.toString(),
      userId: reportedUserDocument.userId.toString(),
      reportedById: reportedUserDocument.reportedById.toString(),
    };
  }
}
