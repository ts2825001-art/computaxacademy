const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;

const MIME_TYPES = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'text/javascript',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.json': 'application/json'
};

const server = http.createServer((req, res) => {
    // Decodes the URL to handle spaces and special characters
    let decodedUrl = decodeURIComponent(req.url);
    
    // Default to index.html if root is requested
    if (decodedUrl === '/' || decodedUrl === '') {
        decodedUrl = '/index.html';
    }

    let filePath = path.join(__dirname, decodedUrl);

    // Get the file extension
    const extname = String(path.extname(filePath)).toLowerCase();
    const contentType = MIME_TYPES[extname] || 'application/octet-stream';

    // Read and serve the file
    fs.readFile(filePath, (error, content) => {
        if (error) {
            // If file does not exist, serve pages/404.html
            const errorPath = path.join(__dirname, 'pages', '404.html');
            fs.readFile(errorPath, (err, errorContent) => {
                if (err) {
                    res.writeHead(500, { 'Content-Type': 'text/plain' });
                    res.end('500 Internal Server Error: Custom 404 page is missing.');
                } else {
                    res.writeHead(404, { 'Content-Type': 'text/html' });
                    res.end(errorContent, 'utf-8');
                }
            });
        } else {
            // Serve the found file
            res.writeHead(200, { 'Content-Type': contentType });
            res.end(content, 'utf-8');
        }
    });
});

server.listen(PORT, () => {
    console.log(`\n======================================================`);
    console.log(`🚀 CompuTax Academy Reorganized Server is running!`);
    console.log(`👉 Access URL: http://localhost:${PORT}/`);
    console.log(`======================================================\n`);
});
