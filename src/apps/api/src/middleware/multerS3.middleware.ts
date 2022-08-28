import multer from 'multer';
import multerS3 from 'multer-s3';
import { S3Client } from '@aws-sdk/client-s3';
import dotenv from 'dotenv';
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

const Uploader = multer({
  fileFilter,
  storage: multerS3({
    acl: 'public-read', // TODO: fix permissions
    s3: s3,
    bucket: 'the-map-project-posts',
    metadata: function (req: unknown, file, cb) {
      cb(null, { fieldName: file.fieldname });
    },
    key: function (req: unknown, file, cb) {
      cb(null, Date.now().toString());
    },
  }),
});

export default Uploader;
