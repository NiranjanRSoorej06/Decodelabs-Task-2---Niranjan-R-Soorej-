# Project 2 - Backend API Development

Simple backend API built with Node.js using the built-in `http` module.

## Endpoints

- `GET /health` - health check
- `GET /api/applications` - list all applications
- `GET /api/applications/:id` - get one application by id
- `POST /api/applications` - create a new application

## Request Body for POST /api/applications

```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "message": "I would like to submit my application."
}
```

## Response Rules

- `200` for successful GET requests
- `201` for successful POST requests
- `400` for invalid input or malformed JSON
- `404` when a route or resource is not found

## Run

```bash
npm start
```