// src/app.js
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const authRoutes = require('./routes/authRoutes');
const adRoutes = require('./routes/adRoutes');

const app = express();

app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:8000',
  credentials: true,
}));
app.use(cookieParser());

app.use('/auth/facebook', authRoutes);
app.use('/ad/facebook', adRoutes);

const port = process.env.PORT || 8080;
app.listen(port, '0.0.0.0', () => {
  console.log(`Auth service listening on port ${port}`);
});
