/*
 * This file contains the functions for the 'event' endpoint.
 * These are used in 'event.router.ts' for the corresponsing functions
 * to each CRUD request.
 */
import { Request, Response } from 'express';
import EventMapper from '../mappers/event.mapper';
import EventService from '../services/event.service';
import { response } from '../types/responseDto.interface';
import { HttpStatus } from '../utils/constants';

const eventService: EventService = new EventService();

//--------
// POST '/invite'
//--------
export const createEvent = async (req: Request, res: Response) => {
  try {
    // invite users
    const eventDomain: EventTypes.EventDomain = await eventService.inviteUsers(
      EventMapper.createEventDtoToDomain({
        type: req.body.type,
        hostId: req.body.jwt.id,
        inviteUsers: req.body.inviteUsers,
        inviteExtras: req.body.inviteExtras,
        location: req.body.location,
        time: req.body.time,
        name: req.body.name,
        address: req.body.address,
        description: req.body.description,
        public: req.body.public,
      }),
      req.body.jwt.firstName,
    );

    // return OK response
    return res
      .status(HttpStatus.OK)
      .json(response(EventMapper.eventDomainToDto(eventDomain, []), null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, `${err}`, null));
  }
};

//--------
// GET '/:id'
//--------
export const getEvent = async (req: Request, res: Response) => {
  try {
    // get event
    const [eventDomain, eventResponseDomains]: [
      EventTypes.EventDomain,
      EventTypes.EventResponseDomain[],
    ] = await eventService.getEvent(req.params.id as string, req.body.jwt.id);

    // return OK response
    return res
      .status(HttpStatus.OK)
      .json(response(EventMapper.eventDomainToDto(eventDomain, eventResponseDomains), null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, `${err}`, null));
  }
};

//--------
// POST '/:id/response'
//--------
export const updateEventResponse = async (req: Request, res: Response) => {
  try {
    // update response, return event
    const [eventDomain, eventResponseDomains]: [
      EventTypes.EventDomain,
      EventTypes.EventResponseDomain[],
    ] = await eventService.updateEventResponse(
      req.params.id as string,
      req.body.jwt.id,
      req.body.response,
    );

    // return OK response
    return res
      .status(HttpStatus.OK)
      .json(response(EventMapper.eventDomainToDto(eventDomain, eventResponseDomains), null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, `${err}`, null));
  }
};
