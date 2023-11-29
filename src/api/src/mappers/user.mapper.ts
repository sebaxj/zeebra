import { Types } from 'mongoose';
import { ReportedUserEntity } from '../models/reportedUser.model';
import { UserEntity } from '../models/user.model';
import {
  IUserRelationship,
  ReportedUserDto,
  UserFullDto,
  UserRelationshipDto,
  UserRestrictedDto,
} from '../types/user.types';

export default class UserMapper {
  public static userEntityToFullDto(userEntity: UserEntity): UserFullDto {
    const userFullDto: UserFullDto = new UserFullDto();
    userFullDto.id = userEntity._id;
    userFullDto.username = userEntity.username;
    userFullDto.firstName = userEntity.firstName;
    userFullDto.lastName = userEntity.lastName;
    userFullDto.phoneCountryCode = userEntity.phoneCountryCode;
    userFullDto.phoneNumber = userEntity.phoneNumber;
    userFullDto.profilePicture = userEntity.profilePicture;
    userFullDto.onesignalId = userEntity.onesignalId;
    userFullDto.private = userEntity.private;

    return userFullDto;
  }

  public static userEntityToRestrictedDto(userEntity: UserEntity): UserRestrictedDto {
    const userRestrictedDto: UserRestrictedDto = new UserRestrictedDto();
    userRestrictedDto.id = userEntity._id;
    userRestrictedDto.username = userEntity.username;
    userRestrictedDto.firstName = userEntity.firstName;
    userRestrictedDto.lastName = userEntity.lastName;
    userRestrictedDto.profilePicture = userEntity.profilePicture;
    userRestrictedDto.private = userEntity.private;

    return userRestrictedDto;
  }

  public static userRelationshipEntityToDto(
    userRelationshipEntity: IUserRelationship,
  ): UserRelationshipDto {
    const userRelationshipDto: UserRelationshipDto = new UserRelationshipDto();
    userRelationshipDto.id = userRelationshipEntity._id;
    userRelationshipDto.blocked = userRelationshipEntity.blocked;
    userRelationshipDto.following = userRelationshipEntity.following;

    if (typeof userRelationshipEntity.primaryUserId === 'string') {
      userRelationshipDto.primaryUserId = { id: userRelationshipEntity.primaryUserId };
    } else if (userRelationshipEntity.primaryUserId instanceof Types.ObjectId) {
      userRelationshipDto.primaryUserId = {
        id: userRelationshipEntity.primaryUserId.toString(),
      };
    } else {
      userRelationshipDto.primaryUserId = UserMapper.userEntityToRestrictedDto(
        userRelationshipEntity.primaryUserId as UserEntity,
      );
    }

    if (typeof userRelationshipEntity.secondaryUserId === 'string') {
      userRelationshipDto.secondaryUserId = { id: userRelationshipEntity.secondaryUserId };
    } else if (userRelationshipEntity.secondaryUserId instanceof Types.ObjectId) {
      userRelationshipDto.secondaryUserId = {
        id: userRelationshipEntity.secondaryUserId.toString(),
      };
    } else {
      userRelationshipDto.secondaryUserId = UserMapper.userEntityToRestrictedDto(
        userRelationshipEntity.secondaryUserId as UserEntity,
      );
    }

    return userRelationshipDto;
  }

  public static reportedUserEntityToDto(reportedUserEntity: ReportedUserEntity): ReportedUserDto {
    const reportedUserDto: ReportedUserDto = new ReportedUserDto();
    reportedUserDto.id = reportedUserEntity._id;
    reportedUserDto.userId = reportedUserEntity.userId.toString();
    reportedUserDto.reportedByUserId = reportedUserEntity.reportedByUserId.toString();

    return reportedUserDto;
  }
}
