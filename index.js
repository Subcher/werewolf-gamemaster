// Serve static files for simple local testing
const express = require('express');
const path = require('path');
const app = express();
const port = process.env.PORT || 3000;
app.use('/images', express.static(path.join(__dirname, 'images'), { maxAge: '7d' }));
app.use(express.static(path.join(__dirname)));
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.listen(port, ()=>console.log(`Server listening on http://localhost:${port}`));

