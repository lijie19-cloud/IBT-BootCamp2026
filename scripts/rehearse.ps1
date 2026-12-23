param([int]$Runs = 2, [switch]$SkipSuite)
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
New-Item -ItemType Directory -Force .tmp | Out-Null
$env:NODE_ENV = 'test'
$env:PORT = '31974'
$env:API_URL = 'http://127.0.0.1:31974'
for ($run = 1; $run -le $Runs; $run++) {
  $watch = [System.Diagnostics.Stopwatch]::StartNew()
  if (!$SkipSuite) {
    npm run build
    if ($LASTEXITCODE) { throw 'Build failed' }
    npm test
    if ($LASTEXITCODE) { throw 'Unit tests failed' }
    npm run test:e2e -- --no-file-parallelism
    if ($LASTEXITCODE) { throw 'End-to-end tests failed' }
  }
  $log = ".tmp/rehearsal-$run.log"
  $api = Start-Process -FilePath (Get-Command node).Source -ArgumentList 'dist/main.js' -WindowStyle Hidden -RedirectStandardOutput $log -RedirectStandardError ".tmp/rehearsal-$run.err" -PassThru
  try {
    $ready = $false
    for ($attempt = 0; $attempt -lt 60; $attempt++) {
      try {
        if ($api.HasExited) { throw 'API exited during startup' }
        Invoke-RestMethod "$env:API_URL/api/v1/health" -TimeoutSec 2 | Out-Null
        $ready = $true
        break
      } catch { Start-Sleep -Seconds 1 }
    }
    if (!$ready) { throw 'API did not start' }
    $trace = node scripts/trace-order.mjs | ConvertFrom-Json
    if ($LASTEXITCODE) { throw 'Order trace failed' }
    $lines = @(Get-Content $log | Where-Object { $_ -like "*$($trace.requestId)*" })
    for ($attempt = 0; $lines.Count -lt 5 -and $attempt -lt 30; $attempt++) {
      Start-Sleep -Seconds 1
      $lines = @(Get-Content $log | Where-Object { $_ -like "*$($trace.requestId)*" })
    }
    if ($lines.Count -lt 5 -or !($lines -match 'Queue job completed')) { throw 'Incomplete trace' }
    if ((Get-Content $log) -match 'Bearer |[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|\b(?:\d{1,3}\.){3}\d{1,3}\b') { throw 'Sensitive value in API log' }
    node scripts/check-contract.mjs
    if ($LASTEXITCODE) { throw 'Contract check failed' }
    $watch.Stop()
    Write-Output "Run $run completed in $($watch.Elapsed.TotalSeconds) seconds with $($lines.Count) correlated lines."
  } finally {
    if (!$api.HasExited) { Stop-Process -Id $api.Id }
    $api.Dispose()
  }
}
