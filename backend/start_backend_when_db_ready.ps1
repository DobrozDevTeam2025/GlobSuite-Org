while ($true) {
    $conn = Test-NetConnection -ComputerName 127.0.0.1 -Port 3306 -InformationLevel Quiet
    if ($conn) {
        Write-Host "MySQL 3306 is online. Starting Django backend server..."
        cd "d:\DOBROZ BACKUP\International logistic\golbsuite\Logistc\backend"
        .\venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
        break
    }
    Start-Sleep -Seconds 3
}
