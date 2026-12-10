param (
    [int]$Port = 8080
)

# Terminate any existing listener on target port
$connections = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
foreach ($conn in $connections) {
    Stop-Process -Id $conn.OwningProcess -Force -ErrorAction SilentlyContinue
}

Write-Host "Starting local server at http://localhost:$Port/ ..."
python -m http.server $Port --bind 0.0.0.0
