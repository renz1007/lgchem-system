<#
.SYNOPSIS
    Starts the LGChem React + Vite dev server and opens selected app pages in the browser.

.DESCRIPTION
    By default, starts `npm run dev` (if not already running) and opens the
    unauthenticated entry pages:
      - /                   (Company Webpage)
      - /store              (E-Commerce Storefront)
      - /login              (Internal Staff Login)
      - /customer/login     (Customer Login)

    Pass -Roles to open the 6 role pages (/customer, /admin, /accounting,
    /sales, /after-sales, /credit-collection) or -All to open all 10 pages
    (best used after signing in with "Remember me" enabled).

.EXAMPLE
    ./start-dev.ps1
    Starts the dev server and opens /, /store, /login, and /customer/login.

.EXAMPLE
    ./start-dev.ps1 -Roles -NoServer
    Opens the 6 role pages against an already-running dev server.

.EXAMPLE
    ./start-dev.ps1 -Web -Store
    Opens only the Company Webpage (/) and Storefront (/store).

.EXAMPLE
    ./start-dev.ps1 -Admin
    Opens only the Admin Portal (/admin).

.EXAMPLE
    ./start-dev.ps1 -Internal
    Opens Login plus all departmental portals (/login, /accounting, /sales, /after-sales, /credit-collection).

.EXAMPLE
    ./start-dev.ps1 -Accounting -NoServer
    Opens /accounting against an already-running dev server.
#>

[CmdletBinding()]
param(
    [switch]$All,
    [switch]$Roles,
    [switch]$Web,
    [switch]$Store,
    [switch]$Internal,
    [switch]$Admin,
    [switch]$Login,
    [switch]$CustomerLogin,
    [switch]$Accounting,
    [switch]$Sales,
    [switch]$AfterSales,
    [switch]$Credit,
    [switch]$Customer,
    [switch]$NoServer,
    [ValidateSet('default', 'chrome', 'edge', 'brave', 'firefox')]
    [string]$Browser = 'default',
    [int]$Port = 5173
)

$ErrorActionPreference = 'Stop'
$baseUrl = "http://localhost:$Port"

function Test-PortOpen {
    param([int]$TargetPort)
    $client = New-Object System.Net.Sockets.TcpClient
    try {
        $async = $client.BeginConnect('127.0.0.1', $TargetPort, $null, $null)
        if ($async.AsyncWaitHandle.WaitOne(250, $false)) {
            $client.EndConnect($async)
            return $true
        }
        return $false
    } catch {
        return $false
    } finally {
        $client.Close()
    }
}

# Build target route list based on switches
$routes = New-Object System.Collections.Generic.List[string]

$hasSpecificSwitch = $Roles -or $Web -or $Store -or $Internal -or $Admin -or $Login -or $CustomerLogin -or $Accounting -or $Sales -or $AfterSales -or $Credit -or $Customer

if ($All) {
    $routes.Add('/')
    $routes.Add('/store')
    $routes.Add('/login')
    $routes.Add('/customer/login')
    $routes.Add('/customer')
    $routes.Add('/admin')
    $routes.Add('/accounting')
    $routes.Add('/sales')
    $routes.Add('/after-sales')
    $routes.Add('/credit-collection')
} elseif (-not $hasSpecificSwitch) {
    $routes.Add('/')
    $routes.Add('/store')
    $routes.Add('/login')
    $routes.Add('/customer/login')
} else {
    if ($Roles) {
        $routes.Add('/customer')
        $routes.Add('/admin')
        $routes.Add('/accounting')
        $routes.Add('/sales')
        $routes.Add('/after-sales')
        $routes.Add('/credit-collection')
    }
    if ($Web)           { $routes.Add('/') }
    if ($Store)         { $routes.Add('/store') }
    if ($Login)         { $routes.Add('/login') }
    if ($CustomerLogin) { $routes.Add('/customer/login') }
    if ($Internal) {
        $routes.Add('/login')
        $routes.Add('/accounting')
        $routes.Add('/sales')
        $routes.Add('/after-sales')
        $routes.Add('/credit-collection')
    }
    if ($Admin)      { $routes.Add('/admin') }
    if ($Accounting) { $routes.Add('/accounting') }
    if ($Sales)      { $routes.Add('/sales') }
    if ($AfterSales) { $routes.Add('/after-sales') }
    if ($Credit)     { $routes.Add('/credit-collection') }
    if ($Customer)   { $routes.Add('/customer') }
}

# Deduplicate while preserving order
$urls = New-Object System.Collections.Generic.List[string]
foreach ($route in $routes) {
    $fullUrl = "$baseUrl$route"
    if (-not $urls.Contains($fullUrl)) {
        $urls.Add($fullUrl)
    }
}

Write-Host "LGChem Dev Launcher" -ForegroundColor Cyan
Write-Host "Target pages:" -ForegroundColor Gray
foreach ($url in $urls) {
    Write-Host "  - $url" -ForegroundColor White
}

function Open-ExternalBrowser {
    param(
        [string[]]$TargetUrls,
        [string]$BrowserChoice = 'default'
    )

    $browserPaths = @{
        chrome  = @(
            "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
            "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
            "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
        )
        edge    = @(
            "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
            "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
        )
        brave   = @(
            "$env:ProgramFiles\BraveSoftware\Brave-Browser\Application\brave.exe",
            "$env:LOCALAPPDATA\BraveSoftware\Brave-Browser\Application\brave.exe"
        )
        firefox = @(
            "$env:ProgramFiles\Mozilla Firefox\firefox.exe",
            "${env:ProgramFiles(x86)}\Mozilla Firefox\firefox.exe"
        )
    }

    $exePath = $null
    if ($BrowserChoice -ne 'default' -and $browserPaths.ContainsKey($BrowserChoice)) {
        $exePath = $browserPaths[$BrowserChoice] | Where-Object { Test-Path $_ } | Select-Object -First 1
    }

    if ($exePath) {
        Start-Process -FilePath $exePath -ArgumentList $TargetUrls
        return
    }

    # explorer.exe always delegates to the Windows default web browser (bypassing VS Code)
    foreach ($u in $TargetUrls) {
        Start-Process -FilePath 'explorer.exe' -ArgumentList $u
        Start-Sleep -Milliseconds 350
    }
}

$serverAlreadyRunning = Test-PortOpen -TargetPort $Port

if ($NoServer -or $serverAlreadyRunning) {
    if ($serverAlreadyRunning) {
        Write-Host "`nVite dev server is already running on port $Port. Opening tabs..." -ForegroundColor Green
    } else {
        Write-Host "`n-NoServer specified. Opening tabs..." -ForegroundColor Yellow
    }

    Open-ExternalBrowser -TargetUrls ($urls.ToArray()) -BrowserChoice $Browser
    exit 0
}

# Ensure dependencies are installed
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $projectRoot

if (-not (Test-Path (Join-Path $projectRoot 'node_modules'))) {
    Write-Host "`nnode_modules not found. Running npm install..." -ForegroundColor Yellow
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Error "npm install failed."
        exit $LASTEXITCODE
    }
}

# Launch a background job to wait for Vite to bind, then open browser tabs
# Join URLs into a single string so Start-Job -ArgumentList does not unwrap the array
$joinedUrls = $urls -join '|'

$openerJob = Start-Job -ScriptBlock {
    param([int]$TargetPort, [string]$JoinedTargetUrls, [string]$BrowserChoice)

    $TargetUrls = $JoinedTargetUrls -split '\|'
    $deadline = (Get-Date).AddSeconds(25)
    $ready = $false

    while ((Get-Date) -lt $deadline) {
        $client = New-Object System.Net.Sockets.TcpClient
        try {
            $async = $client.BeginConnect('127.0.0.1', $TargetPort, $null, $null)
            if ($async.AsyncWaitHandle.WaitOne(250, $false)) {
                $client.EndConnect($async)
                $ready = $true
                break
            }
        } catch {
            # Keep waiting until Vite finishes starting
        } finally {
            $client.Close()
        }
        Start-Sleep -Milliseconds 300
    }

    if ($ready) {
        $browserPaths = @{
            chrome  = @(
                "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
                "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
                "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
            )
            edge    = @(
                "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
                "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
            )
            brave   = @(
                "$env:ProgramFiles\BraveSoftware\Brave-Browser\Application\brave.exe",
                "$env:LOCALAPPDATA\BraveSoftware\Brave-Browser\Application\brave.exe"
            )
            firefox = @(
                "$env:ProgramFiles\Mozilla Firefox\firefox.exe",
                "${env:ProgramFiles(x86)}\Mozilla Firefox\firefox.exe"
            )
        }

        $exePath = $null
        if ($BrowserChoice -ne 'default' -and $browserPaths.ContainsKey($BrowserChoice)) {
            $exePath = $browserPaths[$BrowserChoice] | Where-Object { Test-Path $_ } | Select-Object -First 1
        }

        if ($exePath) {
            Start-Process -FilePath $exePath -ArgumentList $TargetUrls
        } else {
            foreach ($u in $TargetUrls) {
                Start-Process -FilePath 'explorer.exe' -ArgumentList $u
                Start-Sleep -Milliseconds 350
            }
        }
    }
} -ArgumentList $Port, $joinedUrls, $Browser

Write-Host "`nStarting Vite dev server on port $Port (press Ctrl+C to stop)..." -ForegroundColor Green

try {
    npm run dev -- --port $Port
} finally {
    if ($openerJob) {
        Remove-Job -Job $openerJob -Force -ErrorAction SilentlyContinue
    }
}
