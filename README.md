# Secure Oil Price API

An Express.js API secured with multiple middleware layers: IP filtering, CORS, rate limiting, and authentication.

## How to Run

1. Clone the repository
2. Install dependencies:
   ```
   npm install
   ```
3. Start the server:
   ```
   node app.js
   ```
4. The server runs on http://localhost:3000

## API Endpoints

| Method | Endpoint | Protection | Description |
|--------|----------|------------|-------------|
| GET | /api/oil-prices | Bearer Token | Returns oil price data |
| GET | /dashboard | Basic Auth | Shows oil prices in a web page |
| GET | /logout | None | Logs out and clears the session |

## Testing Credentials

- **Bearer Token:** `oil-price-secret-2026`
  - Use header: `Authorization: Bearer oil-price-secret-2026`
- **Dashboard Login:**
  - Username: `admin`
  - Password: `energy123`

## Middleware Stack (in order)

1. **IP Filter** - Only allows localhost (127.0.0.1 / ::1)
2. **CORS** - Restricts origin to http://localhost:3000
3. **Rate Limiter** - 10 requests per minute
4. **Authentication** - Bearer Token on API, Basic Auth on dashboard
