import mongoose from 'mongoose';

// dbName lets several apps share one Atlas cluster/URI without their collections colliding
export async function connectDB(uri) {
  if (!uri) throw new Error('MONGO_URI is not set');
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { dbName: process.env.DB_NAME || 'taskflow' });
  console.log('MongoDB connected');
}
