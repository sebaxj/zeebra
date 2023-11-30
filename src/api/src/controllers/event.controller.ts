import { GraphQLResolveInfo } from 'graphql';
import {
  Arg,
  Authorized,
  Ctx,
  FieldResolver,
  ID,
  Info,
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
    @Info() info: GraphQLResolveInfo,
    @Ctx() ctx: Context,
  ): Promise<EventDto> {
    let token: string | undefined = AuthService.extractTokenFromHeader(
      (ctx as unknown as UnautheticatedContext).headers.authorization ??
        (ctx as unknown as UnautheticatedContext).headers.Authorization,
    );

    if (token) token = this.jwtService.decodeJWT(token).id;

    const populateFields: string[] = [];
    const event: EventDto = await this.eventService.getEvent(id, populateFields, token);
    return event;
  }

  @FieldResolver()
  public async responses(
    @Root() root: EventDto,
    @Info() info: GraphQLResolveInfo,
  ): Promise<EventRSVPDto[]> {
    const populateFields: string[] = [];
    const eventResponses: EventRSVPDto[] = await this.eventService.getEventRSVPs(
      root.id,
      populateFields,
    );
    return eventResponses;
  }

  @Authorized()
  @Mutation((returns) => EventDto)
  public async updateEventRSVP(
    @Arg('id', (type) => ID) id: string,
    @Arg('rsvp') rsvp: string,
    @Info() info: GraphQLResolveInfo,
    @Ctx() ctx: Context,
  ): Promise<EventDto> {
    const populateFields: string[] = [];

    const event: EventDto = await this.eventService.updateEventRSVP(
      id,
      rsvp,
      ctx.jwt.id,
      populateFields,
    );

    return event;
  }
}
