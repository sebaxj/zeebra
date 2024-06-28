import {
  Arg,
  Authorized,
  Ctx,
  FieldResolver,
  ID,
  Mutation,
  Query,
  Resolver,
  ResolverInterface,
  Root,
} from 'type-graphql';
import { Service } from 'typedi';
import AuthService, { Context } from '../services/auth.service.js';
import EventService from '../services/event.service.js';
import JwtService from '../services/jwt.service.js';
import { CreateEventDto, EventDto, EventRSVPDto } from '../types/event.types.js';
import { CheckVerificationCodeDto } from '../types/verificationCode.types.js';
import VerificationService from '../services/verification.service.js';
import UserService from '../services/user.service.js';
import { UserEntity } from '../models/user.model.js';

interface UnautheticatedContext {
  headers: {
    authorization?: string;
    Authorization?: string;
  };
}

@Service()
@Resolver((of) => EventDto)
export default class EventController implements ResolverInterface<EventDto> {
  constructor(
    private readonly eventService: EventService,
    private readonly jwtService: JwtService,
    private readonly verificationService: VerificationService,
    private readonly userService: UserService,
  ) {}

  @Authorized()
  @Mutation((returns) => EventDto)
  public async createEvent(
    @Arg('data') createEventDto: CreateEventDto,
    @Ctx() ctx: Context,
  ): Promise<EventDto> {
    const event: EventDto = await this.eventService.createEvent(createEventDto, ctx.jwt);
    return event;
  }

  @Query((returns) => EventDto)
  public async getEvent(
    @Arg('id', (type) => ID) id: string,
    @Ctx() ctx: Context,
  ): Promise<EventDto> {
    let token: string | undefined = AuthService.extractTokenFromHeader(
      (ctx as unknown as UnautheticatedContext).headers.authorization ??
        (ctx as unknown as UnautheticatedContext).headers.Authorization,
    );

    try {
      if (token) token = this.jwtService.decodeJWT(token).id;
    } catch {
      token = undefined;
    }

    const event: EventDto = await this.eventService.getEvent(id, token);
    return event;
  }

  @Query((returns) => [EventDto])
  public async searchEvents(
    @Ctx() ctx: Context,
    @Arg('query', { nullable: true }) query?: string,
  ): Promise<EventDto[]> {
    let token: string | undefined = AuthService.extractTokenFromHeader(
      (ctx as unknown as UnautheticatedContext).headers.authorization ??
        (ctx as unknown as UnautheticatedContext).headers.Authorization,
    );

    try {
      if (token) token = this.jwtService.decodeJWT(token).id;
    } catch {
      token = undefined;
    }

    const events: EventDto[] = await this.eventService.searchEvents(query, token);
    return events;
  }

  @FieldResolver()
  public async responses(@Root() root: EventDto): Promise<EventRSVPDto[]> {
    const eventResponses: EventRSVPDto[] = await this.eventService.getEventRSVPs(root.id);
    return eventResponses;
  }

  @Mutation((returns) => EventDto)
  public async updateEventRSVP(
    @Arg('id', (type) => ID) id: string,
    @Arg('rsvp') rsvp: string,
    @Ctx() ctx: Context,
    @Arg('verify', { nullable: true }) checkVerificationCodeDto?: CheckVerificationCodeDto,
  ): Promise<EventDto> {
    let token: string | undefined = AuthService.extractTokenFromHeader(
      (ctx as unknown as UnautheticatedContext).headers.authorization ??
        (ctx as unknown as UnautheticatedContext).headers.Authorization,
    );
    if (token) {
      try {
        token = this.jwtService.decodeJWT(token).id;
      } catch {
        throw new Error('Unauthorized');
      }
    } else if (checkVerificationCodeDto) {
      try {
        await this.verificationService.verifyCode(checkVerificationCodeDto);
        const user: UserEntity = await this.userService.findByPhoneNumber(checkVerificationCodeDto);
        token = user._id;
      } catch {
        throw new Error('Unauthorized');
      }
    }

    if (!token) {
      throw new Error('Unauthorized');
    }

    const event: EventDto = await this.eventService.updateEventRSVP(id, rsvp, token);
    return event;
  }
}
