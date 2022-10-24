import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { AWS_REGION } from '../utils/constants';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { createLog, Logger } from '../utils/logger';

// signed url expiration time in seconds
const LINK_EXPIRATION_TIME = 60;

export class S3Service {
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

  // upload photo to s3
  uploadToS3(bucketParams: { Bucket: string; Key: string; Body: Buffer }): Promise<any> {
    return new Promise((resolve, reject) => {
      // Create a command to put the object in the S3 bucket.
      const command = new PutObjectCommand(bucketParams);

      // Create the presigned URL.
      getSignedUrl(this.s3Client, command, {
        expiresIn: LINK_EXPIRATION_TIME,
      })
        .then(async (signedUrl: string) => {
          const response = await fetch(signedUrl, { method: 'PUT', body: bucketParams.Body });
          resolve(response);
        })
        .catch((signedUrlErr: unknown) => {
          Logger.error(createLog('Error getting signed URL.', signedUrlErr as string, null));
          reject(signedUrlErr);
        });
    });
  }
}
