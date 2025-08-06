const express = require('express');
const authRoutes = require('./routes/authRoutes');
const app = express();

app.use('/auth/facebook', authRoutes);

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Auth service listening on port ${port}`));
