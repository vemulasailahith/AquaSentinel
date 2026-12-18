param(
    [string]$Database = 'aquasentinel_test',
    [string]$DatabaseHost = '127.0.0.1',
    [string]$DatabaseUser = 'root',
    [string]$MavenCommand = 'mvn',
    [string]$MySqlCommand = 'mysql',
    [switch]$Offline
)

$ErrorActionPreference = 'Stop'
# The suite clears application rows. Only explicitly named test databases qualify.
if ($Database -notmatch '^aquasentinel_test[a-zA-Z0-9_]*$') {
    throw 'Database must start with aquasentinel_test and contain only letters, digits, or underscores.'
}
if (-not (Test-Path Env:TEST_DB_PASSWORD)) {
    throw 'Set TEST_DB_PASSWORD for the MySQL test account before running this script.'
}

$projectRoot = Split-Path $PSScriptRoot -Parent
$schema = (Get-Content -LiteralPath (Join-Path $projectRoot 'database/schema.sql') -Raw)
$schema = $schema.Replace('aquasentinelDB', $Database)
$previousPassword = $env:MYSQL_PWD
try {
    $env:MYSQL_PWD = $env:TEST_DB_PASSWORD
    $schema | & $MySqlCommand "--host=$DatabaseHost" "--user=$DatabaseUser" --default-character-set=utf8mb4
    if ($LASTEXITCODE -ne 0) { throw 'MySQL schema creation failed.' }
} finally {
    if ($null -eq $previousPassword) { Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue }
    else { $env:MYSQL_PWD = $previousPassword }
}

Push-Location (Join-Path $projectRoot 'backend')
try {
    $offlineArguments = @()
    if ($Offline) { $offlineArguments = @('-o') }
    & $MavenCommand @offlineArguments -B -ntp test `
        "-Dspring.datasource.url=jdbc:mysql://${DatabaseHost}:3306/$Database" `
        '-Dspring.datasource.driver-class-name=com.mysql.cj.jdbc.Driver' `
        "-Dspring.datasource.username=$DatabaseUser" `
        "-Dspring.datasource.password=$env:TEST_DB_PASSWORD" `
        '-Dspring.jpa.hibernate.ddl-auto=none'
    if ($LASTEXITCODE -ne 0) { throw 'MySQL API tests failed. See backend/target/surefire-reports.' }
} finally {
    Pop-Location
}
