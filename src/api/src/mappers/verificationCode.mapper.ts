import { VerificationCodeEntity } from '../models/verificationCode.model';
import { VerificationCodeResponseDto } from '../types/verificationCode.types';

export default class VerificationCodeMapper {
  static verificationCodeEntityToDto(
    verificationCodeEntity: VerificationCodeEntity,
  ): VerificationCodeResponseDto {
    return {
      phoneNumber: verificationCodeEntity.phoneNumber,
      phoneCountryCode: verificationCodeEntity.phoneCountryCode,
    };
  }
}
