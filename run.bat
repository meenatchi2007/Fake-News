@echo off
echo ========================================
echo   Fake News Detector - Starting Server
echo ========================================
cd /d "%~dp0"
echo.
echo Checking model files...
if not exist model.pkl (
    echo model.pkl not found. Training model first...
    python train_model.py
)
echo.
echo Starting Flask server...
echo Open your browser at: http://127.0.0.1:5000
echo Press CTRL+C to stop the server.
echo.
python app.py
pause
