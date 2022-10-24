import sharp from 'sharp';
import dotenv from 'dotenv';
import { createLog, Logger } from '../utils/logger';
import multer from 'multer';
import { AWS_ACL, AWS_REGION, ErrorCode, HttpStatus } from '../utils/constants';
import { response } from '../interfaces/responseDto.interface';
import { Response } from 'express';
import AWS, { AWSError } from 'aws-sdk';
import { S3Service } from '../services/s3.service';
dotenv.config();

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
    const imageSizes: number[] = [50, 250, 500, 1000];

    // base key for images in S3
    const imageBaseKey: string = Date.now().toString() + Math.round(Math.random() * 1e9).toString();

    // resize and format the image
    for (let i = 0; i < imageSizes.length; i++) {
      sharp(req.file.buffer)
        .resize(imageSizes[i], imageSizes[i])
        .toFormat('webp')
        .toBuffer()
        .then((buffer) => {
          // upload buffer to S3

          AWS.config.update({
            region: AWS_REGION,
            accessKeyId: process.env.AWS_ACCESS_KEY_ID as string,
            secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY as string,
          });
          const s3 = new AWS.S3();
          s3.upload({
            Body: buffer,
            ACL: AWS_ACL,
            Bucket: bucket,
            ContentType: 'image/webp',
            Key: imageBaseKey + '-' + imageSizes[i],
          })
            .promise()
            .then((data) => {
              // set the file location in the request body
              if (i === 0) req.file.location = data.Location;
              if (i === 3) next();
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
  };
}
