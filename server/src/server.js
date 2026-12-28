// Load environment variables from server/.env before reading process.env.
require('dotenv').config();

const app = require('./app');

const PORT = Number(process.env.PORT) || 5000;

app.listen(PORT, () => {
  console.log(`Sweety API listening on http://localhost:${PORT}`);
});
