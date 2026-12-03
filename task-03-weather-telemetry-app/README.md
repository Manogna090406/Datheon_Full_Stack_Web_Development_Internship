# AtmosAI — Forecast a Brighter Tomorrow

Real-time weather, 5-day forecast, and air quality telemetry dashboard built with HTML5, CSS3, and JavaScript using the OpenWeatherMap API.

## Live Deployment
- **Live URL:** https://atmosai-weather-telemetry.vercel.app/

## Features
- **Current Weather Telemetry:** Temperature (°C), feels-like temperature, daily high/low, condition badge, local date/time, and dynamic weather SVG icons.
- **Air Quality Index (AQI):** Real-time AQI scale indicator, advisory notes, and pollutant readouts for `PM2.5`, `PM10`, `O₃`, and `NO₂`.
- **Climate Telemetry Sensors:** Humidity, wind speed and compass direction, pressure (`hPa`), visibility (`km`), solar/UV index, and local sunrise/sunset times.
- **5-Day Forecast:** Clickable daily cards with a breakdown panel showing precipitation chance, average humidity, and peak wind speed.
- **Adaptive Themes & Particles:** Weather-responsive color themes and HTML5 canvas particle animations.
- **Search & Controls:** Recent searches in `localStorage`, browser geolocation (`Locate`), manual refresh, 10-minute auto-sync, and an API key modal.

## Project Structure
```text
task-03-weather-telemetry-app/
├── index.html
├── styles.css
├── script.js
└── README.md
```

## Run Locally
- **Python HTTP Server:** `python -m http.server -d task-03-weather-telemetry-app 8001` then open `http://localhost:8001/`
- **VS Code Live Server:** Open `task-03-weather-telemetry-app/index.html` with **Live Server**.
