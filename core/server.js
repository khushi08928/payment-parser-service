/**
 * Simplified server implementation for the17thstudio template
 * This provides the minimal functionality needed for the assessment
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

// HTTP status codes
const HTTP_STATUSES = {
  HTTP_200_OK: 200,
  HTTP_201_CREATED: 201,
  HTTP_400_BAD_REQUEST: 400,
  HTTP_401_UNAUTHORIZED: 401,
  HTTP_403_FORBIDDEN: 403,
  HTTP_404_NOT_FOUND: 404,
  HTTP_500_INTERNAL_SERVER_ERROR: 500,
};

// Store registered handlers
const handlers = [];

/**
 * Create a handler (endpoint)
 */
function createHandler(config) {
  const handlerObject = {
    path: config.path,
    method: config.method || 'get',
    middlewares: config.middlewares || [],
    props: config.props || {},
    handler: config.handler,
  };
  
  handlers.push(handlerObject);
  return handlerObject;
}

/**
 * Load endpoint files from directories
 */
function loadEndpoints(endpointConfigs) {
  for (const config of endpointConfigs) {
    const dirPath = path.join(process.cwd(), config.path);
    
    if (fs.existsSync(dirPath)) {
      const files = fs.readdirSync(dirPath);
      
      for (const file of files) {
        if (file.endsWith('.js')) {
          const filePath = path.join(dirPath, file);
          require(filePath);
        }
      }
    }
  }
}

/**
 * Parse request body
 */
function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    
    req.on('data', chunk => {
      body += chunk.toString();
    });
    
    req.on('end', () => {
      try {
        if (body) {
          resolve(JSON.parse(body));
        } else {
          resolve({});
        }
      } catch (error) {
        reject(error);
      }
    });
    
    req.on('error', reject);
  });
}

/**
 * Start the HTTP server
 */
function startServer(endpointConfigs) {
  // Load all endpoints
  loadEndpoints(endpointConfigs);
  
  const PORT = process.env.PORT || 3000;
  
  const server = http.createServer(async (req, res) => {
    // Set CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    
    // Handle preflight
    if (req.method === 'OPTIONS') {
      res.writeHead(200);
      res.end();
      return;
    }
    
    try {
      // Parse URL
      const url = new URL(req.url, `http://${req.headers.host}`);
      const pathname = url.pathname;
      const method = req.method.toLowerCase();
      
      // Find matching handler
      const handler = handlers.find(h => h.path === pathname && h.method === method);
      
      if (!handler) {
        // Health check endpoint
        if (pathname === '/' && method === 'get') {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            message: 'Payment Instruction Parser API',
            status: 'active',
            version: '1.0.0',
            endpoints: {
              payment_instructions: 'POST /payment-instructions'
            }
          }));
          return;
        }
        
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          error: 'Not Found',
          message: `Route ${method.toUpperCase()} ${pathname} not found`
        }));
        return;
      }
      
      // Parse request body
      const body = await parseBody(req);
      
      // Create request context
      const rc = {
        body: body,
        query: Object.fromEntries(url.searchParams),
        params: {},
        headers: req.headers,
        method: method,
        path: pathname,
        props: handler.props,
        meta: {}
      };
      
      // Create helpers
      const helpers = {
        http_statuses: HTTP_STATUSES
      };
      
      // Execute handler
      const result = await handler.handler(rc, helpers);
      
      // Send response
      const statusCode = result.status || 200;
      res.writeHead(statusCode, { 'Content-Type': 'application/json' });
      
      // For payment instructions, return data directly without wrapping
      if (result.data) {
        res.end(JSON.stringify(result.data));
      } else {
        res.end(JSON.stringify(result));
      }
      
    } catch (error) {
      console.error('Server error:', error);
      
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        error: 'Internal Server Error',
        message: error.message
      }));
    }
  });
  
  server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`API Endpoint: http://localhost:${PORT}/payment-instructions`);
  });
}

module.exports = {
  createHandler,
  startServer,
  HTTP_STATUSES,
};