/**
 * Globally available User interfaces and types
 */
namespace UserTypes {
  /**
   * Type which represents a field which may contain a value of may be undefined
   */
  type nullOrString = string | null;
  type nullOrBoolean = boolean | null;
  type nullOrDate = Date | null;

  /**
   * CreateNewUserDto interface
   */
  interface CreateNewUserDto {
    username: string;
    password: string;
    email: string;
    firstName: string;
    lastName: string;
    private?: nullOrBoolean;
  }

  /**
   * CreateNewUserDomain interface
   */
  interface CreateNewUserDomain extends CreateNewUserDto {}

  /**
   * UserRequestDto interface
   */
  interface UserRequestDto {
    _id?: nullOrString;
    password?: nullOrString;
    username?: nullOrString;
  }

  /**
   * UserRequestDomain interface
   */
  interface UserRequestDomain {
    _id?: nullOrString;
    password?: nullOrString;
    username?: nullOrString;
  }

  /**
   * UserResponseRestrictedDto interface
   */
  interface UserResponseRestrictedDto {
    _id: string;
    profilePicture: nullOrString;
    username: nullOrString;
    firstName: nullOrString;
    lastName: nullOrString;
    private: nullOrBoolean;
    verified: nullOrBoolean;
  }

  /**
   * UserResponseFullDto interface
   */
  interface UserResponseFullDto extends UserResponseRestrictedDto {
    location: nullOrString;
    email: nullOrString;
    confirmed: nullOrBoolean;
    phoneCountryCode: nullOrString;
    phoneNumber: nullOrString;
    previousUsernames: string[] | null;
  }

  /**
   * UserResponseDomain interface
   */
  interface UserResponseDomain extends UserResponseFullDto {
    password: nullOrString;
  }

  /**
   * UserEntity interface
   */
  interface UserEntity extends UserResponseDomain {
    createdAt: nullOrDate;
    updatedAt: nullOrDate;
  }
}
