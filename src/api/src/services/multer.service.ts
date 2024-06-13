import sharp from 'sharp';
import dotenv from 'dotenv';
import multer from 'multer';
import { randomUUID } from 'crypto';
import { Response } from 'express';
import { AWSError } from 'aws-sdk';
import { Service } from 'typedi';
import { AWS_S3_BUCKET, ErrorCode, HttpStatus } from '../utils/constants.js';
import S3Service from './s3.service.js';
import { createLog, Logger } from '../utils/logger.js';
import response from '../utils/response.js';

dotenv.config();

@Service()
export default class MulterService {
  // eslint-disable-next-line @typescript-eslint/no-magic-numbers
  private static readonly imageSizes: readonly [50, 250, 500, 1000] = [50, 250, 500, 1000] as const;
  private readonly s3Service: S3Service = new S3Service();

  /* Multer middleware to verfiy that the file is an image
   * @param: req - Express request object
   * @param: file - Express file object
   * @param: cb - Express callback function
   */
  private fileFilter(req: unknown, file: any, cb: any): void {
    if (file.mimetype === 'image/jpeg' || file.mimetype === 'image/png') {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type, only JPEG and PNG is allowed!'), false);
    }
  }

  /**
   * Extract a file from a multipart/form-data request
   * @param keyName - the name of the key in the form
   * @retrun instance of Multer
   */
  public uploadMedia(keyName: string) {
    return multer({
      fileFilter: this.fileFilter,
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
  private async processAndUpload(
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
          this.s3Service
            .uploadToS3({
              Bucket: AWS_S3_BUCKET,
              Key: `${bucket}${baseKey}-${resizeOption}`,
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
  public sharpifyAndUpload(
    bucket: string,
  ): (req: any, res: Response, next: (error?: unknown) => void) => void | Response {
    return (req: any, res: Response, next: (error?: unknown) => void): void | Response => {
      if (!req.file) {
        Logger.error(createLog('No file provided from Multer.', JSON.stringify(req), null));
        return res
          .status(HttpStatus.BAD_REQUEST)
          .json(response(null, 'No file provided from Multer.', null));
      }

      // UUID for key
      const baseKey: string = randomUUID().toString();

      // synchronously process and upload each image size
      Promise.allSettled([
        this.processAndUpload(req.file.buffer, MulterService.imageSizes[0], bucket, baseKey),
        this.processAndUpload(req.file.buffer, MulterService.imageSizes[1], bucket, baseKey),
        this.processAndUpload(req.file.buffer, MulterService.imageSizes[2], bucket, baseKey),
        this.processAndUpload(req.file.buffer, MulterService.imageSizes[3], bucket, baseKey),
      ])
        .then((results: PromiseSettledResult<void>[]) => {
          // check for any errors
          results.forEach((result: PromiseSettledResult<void>, i: number) => {
            if (result.status === 'rejected') {
              Logger.error(
                createLog(
                  `Error processing and uploading the image size ${MulterService.imageSizes[i]}`,
                  result.reason,
                  null,
                ),
              );
              return res
                .status(HttpStatus.INTERNAL_SERVER_ERROR)
                .json(response(null, 'Error processing and uploading the image.', null));
            }
          });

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
}
