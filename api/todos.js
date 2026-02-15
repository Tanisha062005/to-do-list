import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI;
let cachedClient = null;

async function getClient() {
  if (cachedClient) return cachedClient;
  const client = new MongoClient(uri);
  await client.connect();
  cachedClient = client;
  return client;
}

export default async function handler(req, res) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const client = await getClient();
    const db = client.db('bloomlist');
    const collection = db.collection('appdata');

    if (req.method === 'GET') {
      const data = await collection.findOne({ _id: 'main' });
      return res.status(200).json({
        todos: data?.todos || [],
        weeklyHistory: data?.weeklyHistory || [],
      });
    }

    if (req.method === 'POST') {
      const { todos, weeklyHistory } = req.body;
      await collection.updateOne(
        { _id: 'main' },
        { $set: { todos, weeklyHistory, updatedAt: new Date() } },
        { upsert: true }
      );
      return res.status(200).json({ success: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('API Error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
