# Atatürk Quotes API

A lightweight PHP API and web experience for retrieving curated Atatürk quotations by date, theme, search query or random selection.

## Endpoints

| Endpoint | Description |
|---|---|
| `GET /api/today` | Returns the quotation mapped to the current date in `Europe/Istanbul` |
| `GET /api/date/{MM-DD}` | Returns the quotation for a specific month/day |
| `GET /api/random` | Returns a random quotation |
| `GET /api/list` | Returns all available date keys |
| `GET /api/theme/{theme}` | Returns quotations matching a theme |
| `GET /api/search?q=...` | Searches quotation, context and theme fields |

## Example

```http
GET /api/date/10-29
```

```json
{
  "date": "10-29",
  "data": {
    "quote": "...",
    "context": "...",
    "theme": "..."
  }
}
```

## API behavior

- JSON responses use UTF-8 and preserve Turkish characters.
- Only `GET` requests are supported.
- Date parameters use the `MM-DD` format.
- Search terms must contain at least 2 and at most 100 characters.
- Daily responses are cached until the next midnight in Istanbul.
- Historical date responses may be cached as immutable content.
- Random and search endpoints are returned with `no-store` cache behavior.

## Security headers

The API sends defensive HTTP headers including:

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: same-origin`
- Restricted `Permissions-Policy`

The service is read-only and accepts no state-changing HTTP methods.

## Project files

- `index.php` — API router and response logic
- `quotes.json` — quotation dataset
- `docs.html` — API documentation interface
- `bugun.html` — today's quotation view
- `arama.html` — search interface
- `takvim.html` — date-based browsing
- `embed.html` — embeddable presentation
- `manifest.json` / `sw.js` — PWA support
- `web.config` — IIS routing/configuration

## Requirements

- PHP with JSON support
- `mbstring` for Turkish-aware search and comparison
- IIS/Apache/Nginx routing configured to send API requests to `index.php`

## License

Licensed under the repository's included Apache License 2.0.

## Author

**Mustafa Arda Düşova**  
GitHub: [@dusova](https://github.com/dusova)
