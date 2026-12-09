const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
app.use(express.json());
const port = process.env.PORT || 3000;
const mongoUri = process.env.MONGODB_URI;

app.post('/:collection/:id', async (req, res) => {
  const collectionName = req.params.collection;
  const id = req.params.id;
  const updateFields = req.body; // JSON data containing fields to update
  const client = new MongoClient(mongoUri);

  try {
    const objectId = new ObjectId(id);
    await client.connect();
    const db = client.db();

    const collection = db.collection(collectionName);

    const updateOperation = {
      $set: updateFields,
    };

    const updateResult = await collection.updateOne({ _id: objectId }, updateOperation);

    if (updateResult.modifiedCount === 0) {
      res.status(304).json({ message: "Not modified" });
    } else {
      res.status(200).json({ message: 'Success' });
    }
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    await client.close();
  }
});

// Define the route for resetting page-level progress
app.get('/resetPageLevelProgress', async (req, res) => {
  const courseId = req.query['course-id'];
  const client = new MongoClient(mongoUri);

  try {
    const courseObjectId = new ObjectId(courseId);

    await client.connect();
    const db = client.db();

    const componentsUpdateResult = await db.collection('components').updateMany(
      { "_courseId": courseObjectId, "_extensions._pageLevelProgress._isEnabled": true },
      { $set: { "_extensions._pageLevelProgress._isEnabled": false } }
    );

    const blocksUpdateResult = await db.collection('blocks').updateMany(
      { "_courseId": courseObjectId, "_extensions._pageLevelProgress._isEnabled": false },
      { $set: { "_extensions._pageLevelProgress._isEnabled": true } }
    );

    const responseMessage = `Page-level progress reset successfully. Components updated: ${componentsUpdateResult.modifiedCount}, Blocks updated: ${blocksUpdateResult.modifiedCount}`;
    res.status(200).json({ message: responseMessage });
  } catch (error) {
    console.error('Error resetting page-level progress:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  } finally {
    await client.close();
  }
});

// Start the Express server
app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
