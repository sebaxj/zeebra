import { Field, InputType } from 'type-graphql';
import { VerificationCodeEntity } from '../models/verificationCode.model';

@InputType()
class CreateVerificationCodeDto implements Partial<VerificationCodeEntity> {
  @Field()
  public phoneNumber: string;

  @Field()
  public phoneCountryCode: string;

  @Field({ nullable: true })
  public newUser?: boolean;
}

@InputType()
class CheckVerificationCodeDto extends CreateVerificationCodeDto {
  @Field()
  public code: string;
}

export { CreateVerificationCodeDto, CheckVerificationCodeDto };
