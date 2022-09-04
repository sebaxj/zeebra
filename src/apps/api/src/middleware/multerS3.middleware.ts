import multerS3 from 'multer-s3';
import { S3Client } from '@aws-sdk/client-s3';
import sharp from 'sharp';
import dotenv from 'dotenv';
import { createLog, Logger } from '../utils/logger';
import multer from 'multer';
import { ErrorCode, HttpStatus } from '../utils/constants';
import { response } from '../interfaces/responseDto.interface';
import { Response } from 'express';
import AWS, { AWSError } from 'aws-sdk';
dotenv.config();

// AWS S3 configuration
const S3config = {
  region: 'us-east-1',
  accessKeyId: process.env.AWS_ACCESS_KEY_ID as string,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY as string,
};

// initialize S3 client
const s3 = new S3Client(S3config);

// AWS S3 middleware
const fileFilter = (req: unknown, file: any, cb: any) => {
  if (file.mimetype === 'image/jpeg' || file.mimetype === 'image/png') {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type, only JPEG and PNG is allowed!'), false);
  }
};

/**
 * Upload a file to AWS S3
 * @param acl - the permissions of the file to be uploaded
 * @param bucket - the name of the bucket to upload
 */
export function Uploader(acl: string, bucket: string) {
  return multer({
    fileFilter,
    storage: multerS3({
      acl: acl, // TODO: fix permissions
      s3: s3,
      bucket: bucket,
      metadata: function (req: unknown, file, cb) {
        cb(null, { fieldName: file.fieldname });
      },
      key: function (req: unknown, file, cb) {
        cb(null, Date.now().toString());
      },
    }),
  });
}

/**
 * Extract a file from a multipart/form-data request
 * @param keyName - the name of the key in the form
 * @retrun instance of Multer
 */
export function uploadMedia(keyName: string) {
  return multer({
    fileFilter,
    storage: multer.memoryStorage(),
  }).single(keyName);
}

/**
 * Resize and convert the image to Webp using Sharp, and upload the result to AWS S3
 * @param req - Express request
 * @param res - Express response
 * @param next - Express next function
 */
export function sharpifyAndUpload(req: any, res: Response, next: () => void): void | Response {
  if (req.file === undefined) {
    Logger.error(createLog('No file provided from Multer.', req, null));
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response('No file provided from Multer.', null, null));
  }

  // resize and format the image
  sharp(req.file.buffer)
    .resize(500, 500) // TODO: also save as 50x50, 250x250, 1000x1000
    .toFormat('webp')
    .toBuffer()
    .then((buffer) => {
      // upload buffer to S3
      AWS.config.update({
        region: 'us-east-1',
        accessKeyId: process.env.AWS_ACCESS_KEY_ID as string,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY as string,
      });
      const s3 = new AWS.S3();
      s3.upload({
        Body: buffer,
        ACL: 'public-read', // TODO: fix permissions
        Bucket: 'the-map-project-posts',
        ContentType: 'image/webp',
        Key: Date.now().toString() + Math.round(Math.random() * 1e9).toString(),
      })
        .promise()
        .then((data) => {
          // set the file location in the request body
          req.file.location = data.Location;
          next();
        })
        .catch((S3UploadinigErr: AWSError) => {
          // error deleting the post in S3
          Logger.error(createLog(ErrorCode.AWS_ERROR, `Post: ${req.file}.`, S3UploadinigErr));
          return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, S3UploadinigErr.message, null));
        });
    })
    .catch((sharpErr: any) => {
      Logger.error(createLog('Error parsing the image with Sharp.', sharpErr, null));
      return res
        .status(HttpStatus.INTERNAL_SERVER_ERROR)
        .json(response('Error parsing the image with Sharp.', sharpErr, null));
    });
}

export default Uploader;
