import { VerificationCodeEntity } from '../models/verificationCode.model';
import { VerificationResponseDto } from '../types/verificationCode.types';

export default class VerificationMapper {
  public static verificationCodeEntityToDto(
    verificationCodeEntity: VerificationCodeEntity,
  ): VerificationResponseDto {
    return {
      id: verificationCodeEntity._id,
      phoneNumber: verificationCodeEntity.phoneNumber,
      phoneCountryCode: verificationCodeEntity.phoneCountryCode,
    };
  }
}
