// TODO: why is TypedRequestBody causing an error in the router?
/*
 * This file contains the functions for the 'user' endpoint.
 * These are used in 'user.router.ts' for the corresponsing functions
 * to each CRUD request.
 */

// import user model
import { IUser, User } from '../models/user.model';
import { IToken, Token } from '../models/token.model';
import { UserRelationship } from '../models/userRelationship.model';
import { Request, Response } from 'express';
import { TypedRequestBody } from '../interfaces/typedRequest.interface';
import { UNAUTHORIZED_ERROR, response } from '../interfaces/responseDto.interface';
import { HydratedDocument, Error, Document } from 'mongoose';
import 'dotenv/config';
import * as jwt from 'jsonwebtoken';
import * as bcrypt from 'bcrypt';
import crypto from 'crypto';
import sgMail from '@sendgrid/mail';
const SALT_WORK_FACTOR = 14;
sgMail.setApiKey(process.env.SENDGRID_API_KEY as string);

// max age of a JWT token or cookie
const maxAge = 3 * 60 * 60; // 3 hours
/**
 * Sign a JWT token
 * @param {IUser} user - user to sign token for
 * @returns {string} - signed token
 */
const signJWT = (user: any) => {
  return jwt.sign(
    {
      id: user._id,
      username: user.username,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
    },
    process.env.JWT_SECRET as string,
    {
      expiresIn: maxAge, // 3hrs
    },
  );
};

/**
 * Send an email to a user
 * interface signupEmailMessage {
 *   to: string;
 *   from: string;
 *   subject: string;
 *   text?: string;
 *   html?: string;
 * }
 * @param {string} email - email to send to
 * @param {string} firstName - first name of user
 * @param {string} lastName - last name of user
 * @returns {Promise<void>} - promise that resolves when email is sent
 */
async function sendEmail(email: string, firstName: string, lastName: string): Promise<void> {
  const msg: any = {
    to: email,
    from: 'sxj802@gmail.com',
    subject: 'Welcome to my Startup',
    html: `<strong>Welcome, ${firstName} ${lastName}!</strong><br><br>`,
  };
  try {
    await sgMail.send(msg);
    return Promise.resolve();
  } catch (err: unknown) {
    return Promise.reject(err);
  }
}

//--------
// POST '/register'
//--------
export const createUser = async (
  req: TypedRequestBody<{ username: string; password: string; email: string; firstName: string; lastName: string }>,
  res: Response,
) => {
  // create new user object
  const newUser: HydratedDocument<IUser> = new User({
    username: req.body.username,
    password: req.body.password,
    email: req.body.email,
    firstName: req.body.firstName,
    lastName: req.body.lastName,
  });

  // save new user document to User collection
  newUser
    .save()
    .then((savedUser: any) => {
      // user created successfully
      // create JWT
      const token = signJWT(savedUser);
      res.cookie('jwt', token, {
        httpOnly: true,
        secure: true,
        sameSite: 'strict',
        maxAge: maxAge * 1000,
      });
      // send email to user
      sendEmail(savedUser.email, savedUser.firstName, savedUser.lastName)
        .then(() => {
          return res.status(201).json(response(savedUser, null, null));
        })
        .catch((error: undefined) => {
          return res.status(201).json(response(savedUser, error, null));
        });
    })
    .catch((err: Error) => {
      // error saving the user
      // TODO: what is corrrect error code?
      return res.status(500).json(response(null, err, null));
    });
};

//--------
// GET '/login'
//--------
export const loginUser = async (
  req: TypedRequestBody<{ username: string; password: string; jwt: string }>,
  res: Response,
) => {
  // check for cookie
  if (req.cookies.jwt) {
    // cookie found
    // verify cookie
    try {
      const decodedToken = jwt.verify(req.cookies.jwt, process.env.JWT_SECRET as string);
      if (decodedToken) {
        // cookie verified
        return res.status(200).json(response(decodedToken, null, null)).redirect('/');
      } else {
        // cookie not verified
        return res.status(401).json(response(null, UNAUTHORIZED_ERROR, null));
      }
    } catch (err: any) {
      // error decoding the token
      return res.status(500).json(response(null, err, null)).redirect('/user/logout');
    }
  } else {
    // find user by username
    User.findOne({ username: req.body.username })
      .exec()
      .then((currentUser: any) => {
        if (currentUser === null) {
          // user not found
          // TODO: correct status?
          return res.status(401).json(response(null, 'User not found.', null));
        } else {
          // user found
          // verify password
          bcrypt
            .compare(req.body.password, currentUser.password.toString())
            .then((passwordValidated: boolean) => {
              if (!passwordValidated) {
                // password not validated
                // TODO: correct status?
                return res.status(401).json(response(null, 'Password not validated.', null));
              } else {
                // password validated
                // create JWT
                const token = signJWT(currentUser);
                res.cookie('jwt', token, {
                  httpOnly: true,
                  secure: true,
                  sameSite: 'strict',
                  maxAge: maxAge * 1000,
                });
                return res.status(200).json(response(currentUser, null, null));
              }
            })
            .catch((validationErr: Error) => {
              // error verifying password
              // TODO: correct status?
              return res.status(500).json(response(null, validationErr, null));
            });
        }
      })
      .catch((currentUserErr: Error) => {
        // error finding user
        // TODO: correct status?
        return res.status(500).json(response(null, currentUserErr, null));
      });
  }
};

//--------
// GET '/logout'
//--------
export const logoutUser = async (req: TypedRequestBody<{}>, res: Response) => {
  // clear JWT cookie
  res.clearCookie('jwt');
  // res.redirect('/user/login');
  return res.status(200).json(response(null, null, null));
};

//--------
// PUT '/:username'
//--------
export const updateUser = async (req: Request, res: Response) => {
  // check that user is logged in
  if (req.body.jwt.username !== req.params.username) {
    // user not logged in
    // TODO: correct status?
    return res.status(401).json(response(null, UNAUTHORIZED_ERROR, null));
  } else {
    // if username is not null, add the current username to list of previous usernames
    if (req.body.username !== null && req.body.username !== req.params.username)
      req.body.previousUsernames = [req.params.username];
    // update user and return the result
    User.findOneAndUpdate(
      {
        username: req.params.username,
      },
      { $set: req.body, $currentDate: { lastModified: true } },
      { runValidators: true, new: true },
    )
      .exec()
      .then((savedUser: any) => {
        if (savedUser === null) {
          // user not updated/found
          res.status(500).json(response(null, 'User could not be updated.', null));
        } else {
          // user updated successfully
          // create new JWT
          const token = signJWT(savedUser);
          res.cookie('jwt', token, {
            httpOnly: true,
            secure: true,
            sameSite: 'strict',
            maxAge: maxAge * 1000,
          });

          return res.status(200).json(response(savedUser, null, null));
        }
      })
      .catch((err: Error) => {
        // error updating the user
        return res.status(500).json(response(null, err, null));
      });
  }
};

//--------
// PUT '/password/:username'
//--------
export const updatePassword = (req: Request, res: Response) => {
  // check that user is logged in
  if (req.body.jwt.username !== req.params.username) {
    // user not logged in
    // TODO: correct status?
    return res.status(401).json(response(null, UNAUTHORIZED_ERROR, null));
  } else {
    // pull hashed password from the database and check that the two passwords are different
    User.findOne({ username: req.params.username }, 'password')
      .exec()
      .then((currentUser: any) => {
        if (currentUser === null) {
          // user not found
          // TODO: correct status?
          return res.status(500).json(response(null, 'User not found.', null));
        }
        bcrypt
          .compare(req.body.password, currentUser.password.toString())
          .then((passwordValidated: boolean) => {
            if (passwordValidated) {
              if (req.body.password === req.body.newPassword) {
                // new and old password can't match
                // TODO: correct status?
                return res
                  .status(400)
                  .json(response(null, "New password can't be the same as the old password.", null));
              }
              // update password
              currentUser.set('password', req.body.newPassword);
              // save the updated password
              currentUser
                .save()
                .then((savedUser: Document<any> | null) => {
                  savedUser
                    ? res.status(200).json(response(currentUser, null, null)) // password updated successfully
                    : res.status(500).json(response(null, 'User could not be saved.', null)); // password not updated
                  return;
                })
                .catch((err: Error) => {
                  // TODO: correct status?
                  return res.status(500).json(response(null, err, null));
                });
            } else {
              // password validation failed
              // TODO: correct status?
              return res.status(404).json(response(null, UNAUTHORIZED_ERROR, null));
            }
          })
          .catch((err: Error) => {
            // bcrypt returned an error
            // TODO: correct status?
            return res.status(404).json(response(null, err, null));
          });
      })
      .catch((err: Error) => {
        // error retrieving the user
        // TODO: correct status?
        return res.status(404).json(response(null, err, null));
      });
  }
};

//--------
// PUT '/password-reset/reset'
//--------
export const userResetPassword = (req: Request, res: Response) => {
  // get hashed token from the database
  Token.findOne({ userId: req.body.userId }, ' token ')
    .lean()
    .exec()
    .then((token: IToken | null) => {
      if (token === null) {
        // token not found
        // TODO: correct status?
        return res.status(500).json(response(null, 'Token not found.', null));
      }
      // check that the token is valid
      bcrypt
        .compare(req.body.token, token.token.toString())
        .then(async (validated: boolean) => {
          if (validated === false) {
            console.log(req.body.token, token.token.toString());
            // token not validated
            // TODO: correct status?
            return res.status(500).json(response(null, 'Token not validated.', null));
          }

          // update password
          const password: string = await bcrypt.hash(req.body.password, SALT_WORK_FACTOR);
          User.findOneAndUpdate(
            { _id: req.body.userId },
            { $set: { password: password } },
            { runValidators: true, new: true },
          )
            .lean()
            .exec()
            .then((savedUser: IUser | null) => {
              // password updated successfully
              return res.status(200).json(response(savedUser, null, null)).redirect('/user/login');
            })
            .catch((UserUpdateErr: unknown) => {
              // error updating the user
              // TODO: correct status?
              return res.status(500).json(response(null, UserUpdateErr, null));
            });
        })
        .catch((bcryptErr: unknown) => {
          // bcrypt returned an error
          // TODO: correct status?
          return res.status(500).json(response(null, bcryptErr, null));
        });
    })
    .catch((tokenErr: unknown) => {
      // error retrieving the token
      // TODO: correct status?
      return res.status(500).json(response(null, tokenErr, null));
    });
};

//--------
// PUT '/password-reset/request'
//--------
export const requestPasswordReset = (req: TypedRequestBody<{ email: string }>, res: Response) => {
  // check if user exists
  User.findOne({ email: req.body.email }, ' _id firstName ')
    .lean()
    .exec()
    .then((user: IUser | null) => {
      if (user === null) {
        // user not found
        // TODO: correct status?
        return res.status(500).json(response(null, 'User not found.', null));
      }
      // create token
      const token: string = crypto.randomBytes(36).toString('hex');
      Token.findOneAndUpdate(
        { userId: user._id },
        { $set: { token: token }, $currentDate: { lastModified: true } },
        { upsert: true, runValidators: true, new: true },
      )
        .exec()
        .then(async (tokenResponse: unknown) => {
          // send email
          const msg: any = {
            to: req.body.email,
            from: 'sxj802@gmail.com',
            subject: 'Password Reset Requested',
            html: `<strong>${user.firstName}, reset your password here: ${token}</strong><br><br>`, // TODO: change this to the link to the password reset
          };
          try {
            await sgMail.send(msg);
            return res.status(200).json(response(tokenResponse, null, null));
          } catch (err: unknown) {
            return res.status(500).json(response(null, err, null));
          }
        })
        .catch((tokenErr: unknown) => {
          // error storing the token in the database
          // TODO: correct status?
          return res.status(500).json(response(null, tokenErr, null));
        });
    })
    .catch((userErr: unknown) => {
      // error finding the user in the database
      // TODO: correct status?
      return res.status(500).json(response(null, userErr, null));
    });
};

//--------
// GET '/:username'
//--------
export const getUser = (req: Request, res: Response) => {
  if (req.body.jwt.username === req.params.username) {
    // return own profile
    const labelsToReturn =
      '_id username email firstName lastName location private phoneCountryCode phoneNumber previousUsernames';
    User.findOne({ username: req.params.username }, labelsToReturn)
      .lean()
      .exec()
      .then((currentUser: any) => {
        currentUser
          ? res.status(200).json(response(currentUser, null, null)) // user found successfully
          : res.status(500).json(response(null, 'User not found.', null)); // user not found
        return;
      })
      .catch((err: Error) => {
        // error retrieving user document
        return res.status(404).json(response(null, err, null));
      });
  } else {
    // check for user relationship
    UserRelationship.findOne({ primaryUsername: req.body.jwt.username, secondaryUsername: req.params.username })
      .lean()
      .exec()
      .then((userRelationship: any) => {
        if (userRelationship !== null && userRelationship.following) {
          // requested user has follower/following relationship with the current user
          const labelsToReturn = '_id username firstName lastName location';
          User.findOne({ username: req.params.username }, labelsToReturn)
            .lean()
            .then((requestedUser: any) => {
              requestedUser
                ? res.status(200).json(response(requestedUser, null, null)) // user found successfully
                : res.status(500).json(response(null, 'User not found.', null)); // user not found
              return;
            })
            .catch((requestedUserErr: Error) => {
              // error retrieving user document
              return res.status(404).json(response(null, requestedUserErr, null));
            });
        }
      });

    // check if the requested user has blocked the current user
    UserRelationship.findOne({ primaryUserId: req.params.username, secondaryUserId: req.body.jwt.username })
      .lean()
      .exec()
      .then((userRelationship: any) => {
        if (userRelationship !== null && userRelationship.blocked) {
          return res.status(500).json(response(null, 'User has blocked you.', null));
        }
      })
      .catch((userRelationshipErr: Error) => {
        // error retrieving user relationship document
        // TODO: correct status?
        return res.status(404).json(response(null, userRelationshipErr, null));
      });

    // requested user is a stranger to the current user
    const labelsToReturn = '_id username firstName lastName private';
    User.findOne({ username: req.params.username }, labelsToReturn)
      .lean()
      .exec()
      .then((requestedUser: any) => {
        // if user is blocked, return null
        // TODO: clean up the logic of comparing ObjectId's
        if (requestedUser.blockedUsers.toString().includes(req.body.jwt.id)) {
          return res.status(200).json(response(null, 'User is blocked.', null));
        } else if (requestedUser === null) {
          // user not found
          return res.status(500).json(response(null, 'User not found.', null));
        }
        // user found successfully
        return res.status(200).json(response(requestedUser, null, null));
      })
      .catch((requestedUserErr: Error) => {
        // error retrieving user document
        return res.status(404).json(response(null, requestedUserErr, null));
      });
  }
};

//--------
// PUT '/follow/:username'
//--------
export const followUser = async (req: Request, res: Response) => {
  // check that user is logged in
  if (req.body.jwt.username !== req.params.username) {
    // user not logged in
    // TODO: correct status?
    return res.status(401).json(response(null, UNAUTHORIZED_ERROR, null));
  } else {
    // check that the two usernames don't match
    if (req.body.followUser === req.params.username) {
      return res.status(400).json(response(null, 'Users cannot match.', null));
    }

    // pull the requested user document
    User.findOne({ username: req.body.followUser }, '_id private')
      .lean()
      .exec()
      .then(async (requestedUser: any) => {
        if (requestedUser === null) {
          // requested user couldn't be found
          return res.status(500).json(response(null, 'User not found.', null));
        } else {
          // check if the requested user has blocked the current user
          // FIX: this query is really slow
          const requestedUserRelationship = await UserRelationship.find({
            $or: [
              { primaryUserId: req.body.jwt.id, secondaryUserId: requestedUser._id },
              { primaryUserId: requestedUser._id, secondaryUserId: req.body.jwt.id },
            ],
          }).exec();
          if (requestedUserRelationship.some((doc) => doc.blocked === true)) {
            // requested user has blocked the current user or vice versa
            return res.status(500).json(response(null, 'User has blocked you or you have blocked them.', null));
          } else {
            // else, create a relationship or (update pre-existing relationship)
            // between the current user and the requested user
            let setPending: boolean = false,
              setFollowing: boolean = false;
            requestedUser.private ? (setPending = true) : (setFollowing = true);
            UserRelationship.findOneAndUpdate(
              { primaryUserId: req.body.jwt.id, secondaryUserId: requestedUser._id },
              {
                $set: { pending: setPending, following: setFollowing },
                $currentDate: { lastModified: true },
              },
              { runValidators: true, new: true, upsert: true },
            )
              .exec()
              .then((currentUserRelationship: any) => {
                // return the updated or created user relationship
                return res.status(200).json(response(currentUserRelationship, null, null));
              })
              .catch((currentUserRelationshipErr: Error) => {
                // error updating or creating user relationship
                return res.status(500).json(response(null, currentUserRelationshipErr, null));
              });
          }
        }
      })
      .catch((requestedUserErr: Error) => {
        // error retrieving requested user document
        // TODO: correct status?
        return res.status(500).json(response(null, requestedUserErr, null));
      });
  }
};

//--------
// PUT '/unfollow/:username'
//--------
export const unfollowUser = async (req: Request, res: Response) => {
  // check that user is logged in
  if (req.body.jwt.username !== req.params.username) {
    // user not logged in
    // TODO: correct status?
    return res.status(401).json(response(null, UNAUTHORIZED_ERROR, null));
  } else {
    // check that the two usernames don't match
    if (req.body.unfollowUser === req.params.username) {
      return res.status(400).json(response(null, 'Users cannot match.', null));
    }

    // pull the requested user document
    User.findOne({ username: req.body.unfollowUser }, '_id')
      .lean()
      .exec()
      .then((requestedUser: any) => {
        if (requestedUser === null) {
          // requested user couldn't be found
          return res.status(500).json(response(null, 'User not found.', null));
        }
        // find the user relationship
        UserRelationship.findOneAndUpdate(
          { primaryUserId: req.body.jwt.id, secondaryUserId: requestedUser._id },
          { $set: { following: false }, $currentDate: { lastModified: true } },
          { runValidators: true, new: true },
        )
          .exec()
          .then((currentUserRelationship: any) => {
            if (currentUserRelationship === null) {
              // relationship couldn't be found
              return res.status(500).json(response(null, 'Relationship not found.', null));
            } else {
              // return the updated (friendship deleted) relationship
              return res.status(200).json(response(currentUserRelationship, null, null));
            }
          })
          .catch((requestedUserRelationshipErr: Error) => {
            // error finding the requested user relationship
            return res.status(500).json(response(null, requestedUserRelationshipErr, null));
          });
      })
      .catch((requestedUserErr: Error) => {
        // error retrieving requested user document
        // TODO: correct status?
        return res.status(500).json(response(null, requestedUserErr, null));
      });
  }
};

//--------
// PUT '/block/:username'
//--------
export const blockUser = async (req: Request, res: Response) => {
  // check that user is logged in
  if (req.body.jwt.username !== req.params.username) {
    // user not logged in
    // TODO: correct status?
    return res.status(401).json(response(null, UNAUTHORIZED_ERROR, null));
  } else {
    // pull the requested user document
    User.findOne({ username: req.body.blockUser }, '_id')
      .lean()
      .exec()
      .then(async (requestedUser: any) => {
        if (requestedUser === null) {
          // requested user couldn't be found
          return res.status(500).json(response(null, 'User not found.', null));
        } else {
          // check if the requested user and current user already have a relationship
          // if yes, update. If no, create
          UserRelationship.findOneAndUpdate(
            { primaryUserId: req.body.jwt.id, secondaryUserId: requestedUser._id },
            { $set: { following: false, blocked: true }, $currentDate: { lastModified: true } },
            { upsert: true, runValidators: true, new: true },
          )
            .exec()
            .then((currentUserRelationship) => {
              // return the updated (friendship deleted) relationship
              return res.status(200).json(response(currentUserRelationship, null, null));
            })
            .catch((currentUserRelationshipErr: Error) => {
              // error updating or creating the user relationship
              return res.status(500).json(response(null, currentUserRelationshipErr, null));
            });
        }
      })
      .catch((requestedUserErr: Error) => {
        // error retrieving requested user document
        // TODO: correct status?
        return res.status(500).json(response(null, requestedUserErr, null));
      });
  }
};

//--------
// PUT '/unblock/:username'
//--------
export const unblockUser = async (req: Request, res: Response) => {
  // check that user is logged in
  if (req.body.jwt.username !== req.params.username) {
    // user not logged in
    // TODO: correct status?
    return res.status(401).json(response(null, UNAUTHORIZED_ERROR, null));
  } else {
    // pull the requested user document
    User.findOne({ username: req.body.unblockUser }, '_id')
      .lean()
      .exec()
      .then((requestedUser: any) => {
        if (requestedUser === null) {
          // requested user couldn't be found
          return res.status(500).json(response(null, 'User not found.', null));
        }
        // unblock the user relationship between the current user and requested user
        UserRelationship.findOneAndUpdate(
          { primaryUserId: req.body.jwt.id, secondaryUserId: requestedUser._id },
          { $set: { blocked: false }, $currentDate: { lastModified: true } },
          { runValidators: true, new: true },
        )
          .exec()
          .then((currentUserRelationship: any) => {
            if (currentUserRelationship === null) {
              // relationship couldn't be found
              return res.status(500).json(response(null, 'Relationship not found.', null));
            } else {
              // return the updated (friendship deleted) relationship
              return res.status(200).json(response(currentUserRelationship, null, null));
            }
          })
          .catch((requestedUserRelationshipErr: Error) => {
            // error finding the requested user relationship
            return res.status(500).json(response(null, requestedUserRelationshipErr, null));
          });
      })
      .catch((requestedUserErr: Error) => {
        // error retrieving requested user document
        // TODO: correct status?
        return res.status(500).json(response(null, requestedUserErr, null));
      });
  }
};

//--------
// DELETE '/:username'
//--------
export const deleteUser = async (req: Request, res: Response) => {
  // check that user is logged in
  if (req.body.jwt.username !== req.params.username) {
    // user not logged in
    // TODO: correct status?
    return res.status(401).json(response(null, UNAUTHORIZED_ERROR, null));
  } else {
    // pull hashed password from the database and check that the two passwords are different
    User.findOne({ username: req.params.username }, 'password')
      .exec()
      .then((currentUser: any) => {
        if (currentUser === null) {
          // error finding user document
          return res.status(500).json(response(null, 'User could not be found.', null));
        }
        bcrypt
          .compare(req.body.password, currentUser.password.toString())
          .then((passwordValidated: boolean) => {
            if (passwordValidated) {
              // delete the user from the database (_id, username, and email are used for verification of the correct user)
              User.findOneAndDelete(
                {
                  _id: currentUser._id,
                  username: req.params.username,
                  email: req.body.email,
                },
                async (deletedUserErr: Error, deletedUser: IUser) => {
                  if (deletedUser === null) {
                    // error deleting user
                    return res.status(500).json(response(null, deletedUserErr, null));
                  } else {
                    // user deleted successfully
                    // delete all user relationships
                    const numRelationshipsDeleted = await UserRelationship.deleteMany({
                      primaryUserId: currentUser._id,
                    });

                    return res
                      .status(200)
                      .clearCookie('jwt')
                      .json(response({ deletedUser, numRelationshipsDeleted }, null, null));
                  }
                },
              );
            } else {
              // password validation failed
              // TODO: correct status?
              return res.status(404).json(response(null, 'Incorrect password.', null));
            }
          })
          .catch((passwordVerificationError: Error) => {
            // bcrypt returned an error
            // TODO: correct status?
            return res.status(404).json(response(null, passwordVerificationError, null));
          });
      })
      .catch((currentUserErr: Error) => {
        // error retrieving the user
        // TODO: correct status?
        return res.status(404).json(response(null, currentUserErr, null));
      });
  }
};
