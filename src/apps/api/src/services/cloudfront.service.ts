import CloudFront from 'aws-sdk/clients/cloudfront';
import AWS from 'aws-sdk';
import { Signer } from 'aws-sdk/lib/cloudfront/signer';
import * as fs from 'fs';
import { Service } from 'typedi';

@Service()
export default class CloudfrontService {
  private readonly cloudFront: CloudFront;
  private readonly keyPairId: string;
  private readonly privateKey: string;

  constructor() {
    this.keyPairId = process.env.AWS_CLOUDFRONT_ACCESSKEY_ID || '';
    this.privateKey = fs.readFileSync(`./keys/pk-${this.keyPairId}.cer`).toString();
    this.cloudFront = new CloudFront();
  }

  // Get specific signed url
  public getSignedUrl(url: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const expiry = Math.floor(Date.now() / 1000) + 120; // 2 minutes
      const signer = new AWS.CloudFront.Signer(this.keyPairId, this.privateKey);
      const options = { url: url, expires: expiry };
      signer.getSignedUrl(options, function (err, data) {
        if (err !== null) {
          return reject(err);
        } else {
          return resolve(data);
        }
      });
    });
  }

  // Get specific signed cookies
  public getSignedCookie(domain: string): Promise<Signer.CustomPolicy> {
    return new Promise((resolve, reject) => {
      const expiry = Math.floor(Date.now() / 1000) + 86400; // 1day
      const policy = {
        Statement: [
          {
            Resource: 'https://' + domain + '/*',
            Condition: {
              DateLessThan: { 'AWS:EpochTime': expiry },
            },
          },
        ],
      };
      const policyString = JSON.stringify(policy);
      const signer = new AWS.CloudFront.Signer(this.keyPairId, this.privateKey);
      const options = { url: 'https://' + domain, policy: policyString };
      signer.getSignedCookie(options, function (err, data) {
        if (err !== null) {
          return reject(err);
        } else {
          return resolve(data);
        }
      });
    });
  }

  // invalidate files on the edge
  public invalidateFiles(
    distributionId: string,
    files: string[],
  ): Promise<CloudFront.CreateInvalidationResult> {
    return new Promise((resolve, reject) => {
      const params = {
        DistributionId: distributionId,
        InvalidationBatch: {
          CallerReference: Date.now().toString(),
          Paths: {
            Quantity: files.length,
            Items: files,
          },
        },
      };
      this.cloudFront.createInvalidation(params, function (err, data) {
        if (err !== null) {
          return reject(err);
        } else {
          return resolve(data);
        }
      });
    });
  }
}
