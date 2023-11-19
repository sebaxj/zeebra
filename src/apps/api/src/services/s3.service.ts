import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  DeleteObjectCommandInput,
  DeleteObjectsCommand,
  DeleteObjectsCommandInput,
  DeleteObjectsCommandOutput,
} from '@aws-sdk/client-s3';
import { AWS_REGION } from '../utils/constants';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { createLog, Logger } from '../utils/logger';
import axios, { AxiosError, AxiosResponse } from 'axios';
import { AWSError } from 'aws-sdk';
import { Service } from 'typedi';

// signed url expiration time in seconds
const LINK_EXPIRATION_TIME = 60;

@Service()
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

  public deleteFromS3(input: DeleteObjectsCommandInput): Promise<Array<string | undefined>> {
    return new Promise((resolve, reject) => {
      const command: DeleteObjectsCommand = new DeleteObjectsCommand(input);
      this.s3Client
        .send<DeleteObjectsCommandInput, DeleteObjectsCommandOutput>(command)
        .then((response: DeleteObjectsCommandOutput) => {
          if (response.Errors) {
            const error = new Error(response.Errors.join('.'));
            Logger.error(createLog('Error deleting from S3.', error.message, error));
            return reject(error);
          }
          if (!response.Deleted) {
            Logger.error(
              createLog(
                'Error deleting from S3.',
                'Cannot extract deleted keys from S3 Client response',
                null,
              ),
            );
            return resolve([]);
          }
          return resolve(response.Deleted?.map((deleted) => deleted.Key));
        })
        .catch((err: AWSError) => {
          Logger.error(createLog('Error deleting from S3.', err.message, err));
          return reject(err);
        });
    });
  }
}
