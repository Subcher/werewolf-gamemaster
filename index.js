// Serve static files for simple local testing
const express = require('express');
const path = require('path');
const app = express();
const port = process.env.PORT || 3000;
app.use('/images', express.static(path.join(__dirname, 'images'), { maxAge: '7d' }));
app.use(express.static(path.join(__dirname)));
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.listen(port, () => {
    console.log(`Sur ce PC     : http://localhost:${port}`);
    // adresses à ouvrir depuis un téléphone connecté au même réseau
    for (const list of Object.values(require('os').networkInterfaces())) {
        for (const a of list) {
            if (!a.internal && (a.family === 'IPv4' || a.family === 4)) console.log(`Sur le réseau : http://${a.address}:${port}`);
        }
    }
});

