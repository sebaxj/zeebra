import { UserEntity } from '../models/user.model.js';
import { UserFullDto, UserRestrictedDto } from '../types/user.types.js';

export default class UserMapper {
  public static userEntityToFullDto(userEntity: UserEntity): UserFullDto {
    const userFullDto: UserFullDto = new UserFullDto();
    userFullDto.id = userEntity._id;
    userFullDto.firstName = userEntity.firstName;
    userFullDto.lastName = userEntity.lastName;
    userFullDto.phoneCountryCode = userEntity.phoneCountryCode;
    userFullDto.phoneNumber = userEntity.phoneNumber;
    userFullDto.profilePicture = userEntity.profilePicture;
    userFullDto.private = userEntity.private;

    return userFullDto;
  }

  public static userEntityToRestrictedDto(userEntity: UserEntity): UserRestrictedDto {
    const userRestrictedDto: UserRestrictedDto = new UserRestrictedDto();
    userRestrictedDto.id = userEntity._id;
    userRestrictedDto.firstName = userEntity.firstName;
    userRestrictedDto.lastName = userEntity.lastName;
    userRestrictedDto.profilePicture = userEntity.profilePicture;
    userRestrictedDto.private = userEntity.private;

    return userRestrictedDto;
  }
}
