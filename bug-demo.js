
const http = require('http');

const server = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api/webhook/tokens') {

    let body = '';

    req.on('data', chunk => {
      body += chunk.toString();
    });

    req.on('end', () => {

      try {
        const apiResponse = JSON.parse(body);

        console.log("Received API response:", apiResponse);

        // 1. Check API errors
        if (apiResponse && apiResponse.error) {
          const message = String(apiResponse.error);

          const rateLimited = /too many requests|rate.?limit|429/i.test(message);

          console.error("API Error:", message);

          res.writeHead(rateLimited ? 429 : 502, {
            'Content-Type': 'application/json'
          });

          return res.end(JSON.stringify({
            error: rateLimited
              ? "Rate limited by provider. Please retry later."
              : "External API returned an error.",
            details: message
          }));
        }

        // 2. Validate response structure
        if (!Array.isArray(apiResponse)) {
          console.error("Invalid API response: Expected an array.");

          res.writeHead(502, {
            'Content-Type': 'application/json'
          });

          return res.end(JSON.stringify({
            error: "Invalid API response. Expected an array."
          }));
        }

        // 3. Validate token records
        const invalidToken = apiResponse.find(token =>
          !token ||
          typeof token.symbol !== 'string' ||
          !token.symbol.trim() ||
          token.price === undefined ||
          token.price === null ||
          token.price === '' ||
          !Number.isFinite(Number(token.price))
        );

        if (invalidToken) {
          console.error("Invalid token data:", invalidToken);

          res.writeHead(422, {
            'Content-Type': 'application/json'
          });

          return res.end(JSON.stringify({
            error: "Invalid token symbol or price."
          }));
        }

        // 4. Normalize valid tokens
        const normalizedTokens = apiResponse.map(token => ({
          symbol: token.symbol.trim().toUpperCase(),
          price: Number(token.price)
        }));

        console.log("Data normalized:", normalizedTokens);

        // 5. Successful response
        res.writeHead(200, {
          'Content-Type': 'application/json'
        });

        res.end(JSON.stringify({
          status: "Success",
          count: normalizedTokens.length,
          data: normalizedTokens
        }));

      } catch (error) {

        console.error("REQUEST ERROR:", error.message);

        res.writeHead(400, {
          'Content-Type': 'application/json'
        });

        res.end(JSON.stringify({
          error: "Invalid JSON or request processing error."
        }));
      }

    });
  } else {
    res.writeHead(404, {
      'Content-Type': 'application/json'
    });

    res.end(JSON.stringify({
      error: "Route not found."
    }));
  }
});

server.listen(3000, () => {
  console.log("Crypto API test running on port 3000");
});
