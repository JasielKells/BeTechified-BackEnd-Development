require('dotenv').config();

const checkEnv = require('./config/checkEnv.js');
const connectDB = require('./config/db.js');
const app = require('./app.js');

checkEnv();
connectDB();

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});