require('dotenv').config();
const connectDB = require('./config/db.config');
const server = require('./socket')

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('Set JWT_SECRET in main-server/src/.env to a random value of at least 32 characters.');
  process.exit(1);
}

const PORT = process.env.PORT || 3000;
connectDB()
  .then(() => {
    server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch(() => {
    console.error('Server not started because MongoDB connection failed.');
    process.exit(1); // Exit with error code
  });
