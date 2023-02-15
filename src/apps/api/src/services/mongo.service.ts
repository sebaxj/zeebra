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
    this.mongoClient = new MongoClient((process.env.MONGO_CONN_URL as string).replace('prod', ''));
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
