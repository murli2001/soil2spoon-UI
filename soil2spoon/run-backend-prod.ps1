# Run backend with prod profile. Loads env from .env in project root (e.g. SUPABASE_DB_PASSWORD).
# Usage: from project root, run: .\run-backend-prod.ps1

$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$envFile = Join-Path $root ".env"

if (Test-Path $envFile) {
    Get-Content $envFile | ForEach-Object {
        if ($_ -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$' -and $_ -notmatch '^\s*#') {
            $name = $matches[1].Trim()
            $value = $matches[2].Trim()
            Set-Item -Path "Env:$name" -Value $value
        }
    }
}

$env:SPRING_PROFILES_ACTIVE = "prod"
Push-Location (Join-Path $root "backend")
try {
    mvn spring-boot:run
} finally {
    Pop-Location
}
