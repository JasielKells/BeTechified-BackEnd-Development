const cors = require('cors');
const express = require('express');
const logRequest = require('./middleware/logger.js');
const errorHandler = require('./middleware/errorHandler.js');

const ArticleRoutes = require('./routes/article.route.js');
const UserRoutes = require('./routes/user.route.js');

const app = express();

app.use(express.json());
app.use(cors());
app.use(logRequest);

app.use('/api', ArticleRoutes);
app.use('/api', UserRoutes);

app.use(errorHandler);

module.exports = app;