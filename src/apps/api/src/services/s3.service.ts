import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { AWS_REGION } from '../utils/constants';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { createLog, Logger } from '../utils/logger';
import axios, { AxiosError, AxiosResponse } from 'axios';
import { AWSError } from 'aws-sdk';

// signed url expiration time in seconds
const LINK_EXPIRATION_TIME = 60;

export default class S3Service {
  s3Client: S3Client;

  constructor() {
    this.s3Client = new S3Client({
      region: AWS_REGION,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID as string,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY as string,
      },
    });
  }

  /**
   * Upload a buffer to AWS S3 bucket
   * @param {Bucket: string, Key: string, ContentType: string, Body: Buffer} bucketParams - S3 Bucket parameters
   * @return Promise with signed url
   * @throws Error if upload fails
   */
  public uploadToS3(bucketParams: {
    Bucket: string;
    Key: string;
    ContentType: string;
    Body: Buffer;
  }): Promise<AxiosResponse> {
    return new Promise((resolve, reject) => {
      // Create a command to put the object in the S3 bucket.
      const command: PutObjectCommand = new PutObjectCommand(bucketParams);

      // set signed URL
      getSignedUrl(this.s3Client as any, command as any, {
        expiresIn: LINK_EXPIRATION_TIME,
      })
        .then(async (signedUrl: string) => {
          axios
            .put(signedUrl, bucketParams.Body, {
              headers: { 'Content-Type': bucketParams.ContentType },
            })
            .then((axiosResponse: AxiosResponse) => {
              return resolve(axiosResponse.data);
            })
            .catch((axiosError: AxiosError) => {
              Logger.error(
                createLog('Error uploading the image with Axios.', axiosError.message, null),
              );
              return reject(axiosError);
            });
        })
        .catch((signedUrlErr: AWSError) => {
          Logger.error(createLog('Error getting signed URL.', signedUrlErr.message, null));
          return reject(signedUrlErr);
        });
    });
  }
}
