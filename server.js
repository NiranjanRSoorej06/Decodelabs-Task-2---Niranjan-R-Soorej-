const http = require('http');
const { URL } = require('url');

const PORT = process.env.PORT || 3000;

const applications = [];
let nextId = 1;

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(payload));
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';

    req.on('data', (chunk) => {
      body += chunk;

      if (body.length > 1e6) {
        reject(new Error('Request body too large'));
        req.destroy();
      }
    });

    req.on('end', () => {
      if (!body) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(body));
      } catch (error) {
        reject(new Error('Invalid JSON payload'));
      }
    });

    req.on('error', reject);
  });
}

function validateApplicationPayload(payload) {
  const errors = [];

  if (typeof payload.name !== 'string' || payload.name.trim().length < 2) {
    errors.push('name must be a string with at least 2 characters');
  }

  if (typeof payload.email !== 'string' || !/^\S+@\S+\.\S+$/.test(payload.email.trim())) {
    errors.push('email must be a valid email address');
  }

  if (typeof payload.message !== 'string' || payload.message.trim().length < 10) {
    errors.push('message must be a string with at least 10 characters');
  }

  return errors;
}

function buildApplicationResponse(application) {
  return {
    id: application.id,
    name: application.name,
    email: application.email,
    message: application.message,
    status: application.status,
    createdAt: application.createdAt,
  };
}

const server = http.createServer(async (req, res) => {
  const requestUrl = new URL(req.url, `http://${req.headers.host}`);

  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    sendJson(res, 200, { success: true });
    return;
  }

  if (requestUrl.pathname === '/health' && req.method === 'GET') {
    sendJson(res, 200, {
      success: true,
      message: 'API is running',
    });
    return;
  }

  if (requestUrl.pathname === '/api/applications' && req.method === 'GET') {
    sendJson(res, 200, {
      success: true,
      count: applications.length,
      data: applications.map(buildApplicationResponse),
    });
    return;
  }

  if (requestUrl.pathname.startsWith('/api/applications/') && req.method === 'GET') {
    const id = Number(requestUrl.pathname.split('/').pop());
    const application = applications.find((entry) => entry.id === id);

    if (!Number.isInteger(id) || !application) {
      sendJson(res, 404, {
        success: false,
        message: 'Application not found',
      });
      return;
    }

    sendJson(res, 200, {
      success: true,
      data: buildApplicationResponse(application),
    });
    return;
  }

  if (requestUrl.pathname === '/api/applications' && req.method === 'POST') {
    try {
      const payload = await readRequestBody(req);
      const validationErrors = validateApplicationPayload(payload);

      if (validationErrors.length > 0) {
        sendJson(res, 400, {
          success: false,
          message: 'Validation failed',
          errors: validationErrors,
        });
        return;
      }

      const newApplication = {
        id: nextId++,
        name: payload.name.trim(),
        email: payload.email.trim().toLowerCase(),
        message: payload.message.trim(),
        status: 'received',
        createdAt: new Date().toISOString(),
      };

      applications.push(newApplication);

      sendJson(res, 201, {
        success: true,
        message: 'Application created successfully',
        data: buildApplicationResponse(newApplication),
      });
    } catch (error) {
      sendJson(res, 400, {
        success: false,
        message: error.message,
      });
    }
    return;
  }

  if (requestUrl.pathname.startsWith('/api/applications/') && req.method === 'PUT') {
    try {
      const id = Number(requestUrl.pathname.split('/').pop());
      const application = applications.find((entry) => entry.id === id);

      if (!Number.isInteger(id) || !application) {
        sendJson(res, 404, {
          success: false,
          message: 'Application not found',
        });
        return;
      }

      const payload = await readRequestBody(req);
      const validationErrors = validateApplicationPayload(payload);

      if (validationErrors.length > 0) {
        sendJson(res, 400, {
          success: false,
          message: 'Validation failed',
          errors: validationErrors,
        });
        return;
      }

      application.name = payload.name.trim();
      application.email = payload.email.trim().toLowerCase();
      application.message = payload.message.trim();

      sendJson(res, 200, {
        success: true,
        message: 'Application updated successfully',
        data: buildApplicationResponse(application),
      });
    } catch (error) {
      sendJson(res, 400, {
        success: false,
        message: error.message,
      });
    }
    return;
  }

  if (requestUrl.pathname.startsWith('/api/applications/') && req.method === 'DELETE') {
    const id = Number(requestUrl.pathname.split('/').pop());
    const index = applications.findIndex((entry) => entry.id === id);

    if (!Number.isInteger(id) || index === -1) {
      sendJson(res, 404, {
        success: false,
        message: 'Application not found',
      });
      return;
    }

    const deletedApplication = applications.splice(index, 1)[0];

    sendJson(res, 200, {
      success: true,
      message: 'Application deleted successfully',
      data: buildApplicationResponse(deletedApplication),
    });
    return;
  }

  sendJson(res, 404, {
    success: false,
    message: 'Route not found',
  });
});

server.listen(PORT, () => {
  console.log(`Backend API running on http://localhost:${PORT}`);
});