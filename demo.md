# Addis Eats demonstration

Prepare the environment using [README.md](README.md). Install dependencies and
start Redis before timing the demonstration. Use PowerShell at the repository
root. The two timed rehearsals used this prepared environment.

## 1. Build

```powershell
npm run build
```

## 2. Run unit tests

```powershell
npm test
```

## 3. Run end-to-end tests

```powershell
npm run test:e2e -- --no-file-parallelism
```

## 4. Start the API

```powershell
New-Item -ItemType Directory -Force .tmp | Out-Null
$env:NODE_ENV = 'test'
$env:PORT = '31974'
$env:API_URL = 'http://127.0.0.1:31974'
npm run start:prod | Tee-Object -FilePath .tmp/demo-api.log
```

Open http://127.0.0.1:31974/docs. Keep this terminal open.

## 5. Place an order

In a second terminal, run

```powershell
$env:API_URL = 'http://127.0.0.1:31974'
$trace = node scripts/trace-order.mjs | ConvertFrom-Json
$trace
```

## 6. Inspect the trace

```powershell
Select-String -Path .tmp/demo-api.log -Pattern $trace.requestId
```

Wait for Queue job completed and repeat the search if necessary.

## 7. Check the contract

```powershell
node scripts/import-openapi.mjs
node scripts/check-contract.mjs
```

## 8. Stop and review

Press Ctrl+C in the API terminal. Stop the Redis instance you started.
For Docker Compose, run `docker compose down`.

The automated rehearsal uses the same build, test, API, trace and contract
checks through `scripts/rehearse.ps1 -Runs 2`. It starts and stops the API
automatically. See [rehearsal results](docs/rehearsal-results.md).
