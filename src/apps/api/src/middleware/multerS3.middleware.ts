import sharp from 'sharp';
import dotenv from 'dotenv';
import { createLog, Logger } from '../utils/logger';
import multer from 'multer';
import { ErrorCode, HttpStatus } from '../utils/constants';
import { response } from '../interfaces/responseDto.interface';
import { Response } from 'express';
import { AWSError } from 'aws-sdk';
import { S3Service } from '../services/s3.service';
import { randomUUID } from 'crypto';
dotenv.config();

// image resize options
enum ResizeOptions {
  SMALL50 = 50,
  MEDIUM250 = 250,
  LARGE500 = 500,
  LARGE1000 = 1000,
}

// s3 upload service
const s3Service = new S3Service();

/* Multer middleware to verfiy that the file is an image
 * @param: req - Express request object
 * @param: file - Express file object
 * @param: cb - Express callback function
 */
const fileFilter = (req: unknown, file: any, cb: any) => {
  if (file.mimetype === 'image/jpeg' || file.mimetype === 'image/png') {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type, only JPEG and PNG is allowed!'), false);
  }
};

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
 * @param bucket - AWS bucket name
 */
export function sharpifyAndUpload(bucket: string) {
  return (req: any, res: Response, next: (error?: any) => void): void | Response => {
    // TODO: create interface for req which extends Express.Request
    if (req.file === undefined) {
      Logger.error(createLog('No file provided from Multer.', req, null));
      return res.status(HttpStatus.BAD_REQUEST).json(response(null, 'No file provided from Multer.', null));
    }

    // sizes to resize image to
    const imageSizes: number[] = [
      ResizeOptions.SMALL50,
      ResizeOptions.MEDIUM250,
      ResizeOptions.LARGE500,
      ResizeOptions.LARGE1000,
    ];

    // UUID for key
    const imageBaseKey: string = randomUUID().toString();

    // resize and format the image
    for (let i = 0; i < imageSizes.length; i++) {
      sharp(req.file.buffer)
        .resize(imageSizes[i], imageSizes[i])
        .toFormat('webp')
        .toBuffer()
        .then((buffer: Buffer) => {
          // upload buffer to S3
          const key: string = imageBaseKey + '-' + imageSizes[i];
          s3Service
            .uploadToS3({
              Bucket: bucket,
              Key: key,
              ContentType: 'image/webp',
              Body: buffer,
            })
            .then(() => {
              // set the file location in the request body
              req.file.location = key;
              if (i === 3) {
                req.file.location = key.split('-').slice(0, -1).join('-');
                next();
              }
            })
            .catch((S3UploadinigErr: AWSError) => {
              // error deleting the post in S3
              Logger.error(createLog(ErrorCode.AWS_ERROR, `Post: ${req.file}.`, S3UploadinigErr));
              return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, S3UploadinigErr.message, null));
            });
        })
        .catch((sharpErr: unknown) => {
          Logger.error(createLog('Error parsing the image with Sharp.', sharpErr as string, null));
          return res
            .status(HttpStatus.INTERNAL_SERVER_ERROR)
            .json(response('Error parsing the image with Sharp.', sharpErr, null));
        });
    }
  };
}
