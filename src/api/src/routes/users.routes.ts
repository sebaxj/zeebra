import { NextFunction, Router, Request, Response } from 'express';
import { Container } from 'typedi';
import bodyParser from 'body-parser';
import UserController from '../controllers/user.controller.js';
import AuthService from '../services/auth.service.js';
import MulterService from '../services/multer.service.js';

const router = Router();
const userController: UserController = Container.get(UserController);
const multerService: MulterService = Container.get(MulterService);

function asyncHandler(
  fn: (req: Request, res: Response) => Promise<unknown>,
): (req: Request, res: Response, next: NextFunction) => void {
  return function handler(req: Request, res: Response, next: NextFunction): void {
    Promise.resolve(fn(req, res)).catch(next);
  };
}

// parse requests of content-type - application/x-www-form-urlencoded
router.use(bodyParser.urlencoded({ extended: true, limit: '18mb' }));

router.get(
  '/',
  [
    AuthService.middlewareAuthChecker,
    multerService.uploadMedia('profilePicture'),
    multerService.sharpifyAndUpload('profile-pictures/'),
  ],
  asyncHandler(userController.updateProfilePicture),
);

export default router;
