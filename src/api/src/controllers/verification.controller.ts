import UserService from '../services/user.service';
import SmsService from '../services/sms.service';
import { Arg, Mutation, Resolver } from 'type-graphql';
import { Service } from 'typedi';
import {
  CheckVerificationCodeDto,
  CreateVerificationCodeDto,
  VerificationResponseDto,
} from '../types/verificationCode.types';
import { VerificationCodeEntity } from '../models/verificationCode.model';
import VerificationMapper from '../mappers/verification.mapper';

@Service()
@Resolver()
export default class VerificationController {
  constructor(
    private readonly smsService: SmsService,
    private readonly userService: UserService,
  ) {}

  @Mutation((returns) => VerificationResponseDto, { nullable: true })
  public async requestVerificationCode(
    @Arg('data') createVerificationCodeDto: CreateVerificationCodeDto,
  ): Promise<VerificationResponseDto> {
    if (createVerificationCodeDto.newUser) {
      // check if phone number belongs to a registered user
      await this.userService.findPhoneNumber(createVerificationCodeDto);
    }

    const verificationCodeEntity: VerificationCodeEntity =
      await this.userService.createVerificationCode({
        phoneCountryCode: createVerificationCodeDto.phoneCountryCode,
        phoneNumber: createVerificationCodeDto.phoneNumber,
      });

    // send SMS to user
    await this.smsService.sendVerificationCode(
      createVerificationCodeDto.phoneCountryCode + createVerificationCodeDto.phoneNumber,
      verificationCodeEntity.code,
    );

    return VerificationMapper.verificationCodeEntityToDto(verificationCodeEntity);
  }

  @Mutation((returns) => VerificationResponseDto, { nullable: true })
  public async verifyCode(
    @Arg('data') checkVerificationCodeDto: CheckVerificationCodeDto,
  ): Promise<VerificationResponseDto> {
    const verificationResponseDto: VerificationResponseDto =
      await this.userService.verifyCode(checkVerificationCodeDto);
    return verificationResponseDto;
  }
}
