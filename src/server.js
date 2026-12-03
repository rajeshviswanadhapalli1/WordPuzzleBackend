require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const {connectDB} = require('./config/db');
const routes = require('./routes');
const {ensureLevelsExist} = require('./controllers/levelController');

const app = express();
const PORT = process.env.PORT || 5001;

app.use(helmet());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN === '*' ? true : process.env.CORS_ORIGIN,
  }),
);
app.use(express.json());

app.use('/api', routes);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({success: false, message: 'Internal server error'});
});

async function start() {
  await connectDB();
  const levelCount = await ensureLevelsExist(50);
  console.log(`Auto-generated levels ready: ${levelCount}`);

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Word Puzzle API listening on http://localhost:${PORT}`);
  });
}

start().catch(error => {
  console.error('Failed to start server:', error.message);
  process.exit(1);
});
