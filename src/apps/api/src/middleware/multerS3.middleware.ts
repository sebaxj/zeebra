import sharp from 'sharp';
import dotenv from 'dotenv';
import { createLog, Logger } from '../utils/logger';
import multer from 'multer';
import { AWS_S3_BUCKET, ErrorCode, HttpStatus } from '../utils/constants';
import { response } from '../types/responseDto.interface';
import { Response } from 'express';
import { AWSError } from 'aws-sdk';
import { S3Service } from '../services/s3.service';
import { randomUUID } from 'crypto';
dotenv.config();

// image resize options
const imageSizes: number[] = [50, 250, 500, 1000];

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
 * Private method to resize, reformat, and uplaod media to s3
 * @param {Buffer} buffer
 * @param {number} resizeOption
 * @param {string} bucket - S3 bucket
 * @param {string} baseKey - base UUID to share across all sizes
 * @returns {Promise<void>} void promise if successful
 */
function processAndUpload(
  buffer: Buffer,
  resizeOption: number,
  bucket: string,
  baseKey: string,
): Promise<void> {
  return new Promise((resolve, reject) => {
    sharp(buffer)
      .resize(resizeOption, resizeOption)
      .toFormat('webp')
      .toBuffer()
      .then((formattedBuffer: Buffer) => {
        // upload buffer to S3
        s3Service
          .uploadToS3({
            Bucket: AWS_S3_BUCKET,
            Key: bucket + baseKey + '-' + resizeOption,
            ContentType: 'image/webp',
            Body: formattedBuffer,
          })
          .then(() => {
            return resolve();
          })
          .catch((S3UploadinigErr: AWSError) => {
            // error deleting the post in S3
            Logger.error(createLog(ErrorCode.AWS_ERROR, `Post: ${baseKey}.`, S3UploadinigErr));
            return reject(S3UploadinigErr);
          });
      })
      .catch((sharpErr: unknown) => {
        Logger.error(createLog('Error parsing the image with Sharp.', sharpErr as string, null));
        return reject(sharpErr);
      });
  });
}

/**
 * Resize and convert the image to Webp using Sharp, and upload the result to AWS S3
 * @param bucket - AWS bucket name
 */
export function sharpifyAndUpload(bucket: string) {
  return (req: any, res: Response, next: (error?: any) => void): void | Response => {
    if (req.file === undefined) {
      Logger.error(createLog('No file provided from Multer.', req, null));
      return res
        .status(HttpStatus.BAD_REQUEST)
        .json(response(null, 'No file provided from Multer.', null));
    }

    // UUID for key
    const baseKey: string = randomUUID().toString();

    // synchronously process and upload each image size
    Promise.all([
      processAndUpload(req.file.buffer, imageSizes[0] as number, bucket, baseKey),
      processAndUpload(req.file.buffer, imageSizes[1] as number, bucket, baseKey),
      processAndUpload(req.file.buffer, imageSizes[2] as number, bucket, baseKey),
      processAndUpload(req.file.buffer, imageSizes[3] as number, bucket, baseKey),
    ])
      .then(() => {
        // set the key to the request object
        req.file.location = baseKey;
        next();
      })
      .catch((err: unknown) => {
        Logger.error(createLog('Error processing and uploading the image.', err as string, null));
        return res
          .status(HttpStatus.INTERNAL_SERVER_ERROR)
          .json(response(null, 'Error processing and uploading the image.', null));
      });
  };
}
