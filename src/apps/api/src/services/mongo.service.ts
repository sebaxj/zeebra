import { Collection, Db, MongoClient, MongoError } from 'mongodb';
import { IPost } from '../models/post.model';
import { IUser } from '../models/user.model';
import { createLog, Logger } from '../utils/logger';

class MongoService {
  mongoClient: MongoClient;

  private db: Db;

  Users: Collection<IUser>;

  Posts: Collection<IPost>;

  constructor() {
    this.mongoClient = new MongoClient(
      `mongodb+srv://${process.env.MONGODB_USERNAME}:${process.env.MONGODB_PASSWORD}@${process.env.MONGODB_HOST}/${process.env.MONGODB_DATABASE}?retryWrites=true&w=majority`,
    );
  }

  async init(): Promise<void> {
    try {
      await this.mongoClient.connect();
      this.db = this.mongoClient.db('prod');
      this.Users = this.db.collection('users');
      this.Posts = this.db.collection('posts');
      Logger.info('Connected to MongoDB.');
    } catch (err: unknown) {
      Logger.error(createLog((err as MongoError).name, (err as MongoError).errmsg, null));
    }
  }

  async close(): Promise<void> {
    try {
      await this.mongoClient.close();
    } catch (err: unknown) {
      Logger.error(createLog((err as MongoError).name, (err as MongoError).errmsg, null));
    }
  }
}

module.exports = new MongoService();
