import UserService from '../services/user.service';
import SmsService from '../services/sms.service';
import { Arg, Mutation, Resolver, FieldResolver, Root } from 'type-graphql';
import { Service } from 'typedi';
import {
  CheckVerificationCodeDto,
  CreateVerificationCodeDto,
  VerificationResponseDto,
} from '../types/verificationCode.types';
import { VerificationCodeEntity } from '../models/verificationCode.model';
import VerificationMapper from '../mappers/verification.mapper';
import { UserDto } from '../types/user.types';
import VerificationService from '../services/verification.service';

@Service()
@Resolver((of) => VerificationResponseDto)
export default class VerificationController {
  constructor(
    private readonly smsService: SmsService,
    private readonly userService: UserService,
    private readonly verificationService: VerificationService,
  ) {}

  @Mutation((returns) => VerificationResponseDto, { nullable: true })
  public async requestVerificationCode(
    @Arg('data') createVerificationCodeDto: CreateVerificationCodeDto,
  ): Promise<VerificationResponseDto> {
    const verificationCodeEntity: VerificationCodeEntity =
      await this.verificationService.createVerificationCode({
        phoneCountryCode: createVerificationCodeDto.phoneCountryCode,
        phoneNumber: createVerificationCodeDto.phoneNumber,
      });

    await this.smsService.sendVerificationCode(
      createVerificationCodeDto.phoneCountryCode + createVerificationCodeDto.phoneNumber,
      verificationCodeEntity.code,
    );

    return VerificationMapper.verificationCodeEntityToDto(verificationCodeEntity);
  }

  @FieldResolver((returns) => String, { nullable: true })
  public async firstName(@Root() root: CreateVerificationCodeDto): Promise<string | null> {
    const user: typeof UserDto | null = await this.userService.findByPhoneNumber(root);
    if (user?.firstName) {
      return user.firstName;
    }
    return null;
  }

  @Mutation((returns) => VerificationResponseDto, { nullable: true })
  public async verifyCode(
    @Arg('data') checkVerificationCodeDto: CheckVerificationCodeDto,
  ): Promise<VerificationResponseDto> {
    const verificationResponseDto: VerificationResponseDto =
      await this.verificationService.verifyCode(checkVerificationCodeDto);
    return verificationResponseDto;
  }
}
