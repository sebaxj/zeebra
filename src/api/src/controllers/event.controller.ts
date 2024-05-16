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
import AuthService, { Context } from '../services/auth.service';
import EventService from '../services/event.service';
import JwtService from '../services/jwt.service';
import { CreateEventDto, EventDto, EventRSVPDto } from '../types/event.types';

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

    const events: EventDto[] = await this.eventService.searchEvents(query ?? '', token);
    return events;
  }

  @FieldResolver()
  public async responses(@Root() root: EventDto): Promise<EventRSVPDto[]> {
    const eventResponses: EventRSVPDto[] = await this.eventService.getEventRSVPs(root.id);
    return eventResponses;
  }

  @Authorized()
  @Mutation((returns) => EventDto)
  public async updateEventRSVP(
    @Arg('id', (type) => ID) id: string,
    @Arg('rsvp') rsvp: string,
    @Ctx() ctx: Context,
  ): Promise<EventDto> {
    const event: EventDto = await this.eventService.updateEventRSVP(id, rsvp, ctx.jwt.id);

    return event;
  }
}
