import { UserEntity } from '../models/user.model';
import { UserResponseFullDto, UserResponseRestrictedDto } from '../types/user.types';

export default class UserMapper {
  static userEntityToFullResponseDto(userEntity: UserEntity): UserResponseFullDto {
    return {
      id: userEntity.id,
      username: userEntity.username,
      firstName: userEntity.firstName,
      lastName: userEntity.lastName,
      phoneCountryCode: userEntity.phoneCountryCode,
      phoneNumber: userEntity.phoneNumber,
      profilePicture: userEntity.profilePicture,
      onesignalId: userEntity.onesignalId,
      private: userEntity.private,
    };
  }

  static userEntityToRestrictedResponseDto(userEntity: UserEntity): UserResponseRestrictedDto {
    return {
      id: userEntity.id,
      username: userEntity.username,
      firstName: userEntity.firstName,
      lastName: userEntity.lastName,
      profilePicture: userEntity.profilePicture,
      private: userEntity.private,
    };
  }
}
