import { Router } from 'express';
import Container from 'typedi';
import UserController from '../controllers/user.controller';
import AuthService from '../services/auth.service';
import MulterService from '../services/multer.service';

const router = Router();
const userController: UserController = Container.get(UserController);
const multerService: MulterService = Container.get(MulterService);

router.get(
  '/',
  [
    AuthService.middlewareAuthChecker,
    multerService.uploadMedia('profilePicture'),
    multerService.sharpifyAndUpload('profile-pictures/'),
  ],
  userController.updateProfilePicture,
);

export default router;
