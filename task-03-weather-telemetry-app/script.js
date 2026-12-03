const CONFIG = {
    BASE_URL: "https://api.openweathermap.org/data/2.5",
    DEFAULT_API_KEY: "89b803e4a650606290dbf1d9ebe7fb92",
    STORAGE_KEYS: {
        API_KEY: "atmosai_owm_api_key",
        HISTORY: "atmosai_search_history",
        LAST_CITY: "atmosai_last_city"
    },
    AUTO_REFRESH_MS: 10 * 60 * 1000,
    MAX_HISTORY: 6
};

class AtmosAITelemetryApp {
    constructor() {
        this.apiKey = localStorage.getItem(CONFIG.STORAGE_KEYS.API_KEY) || CONFIG.DEFAULT_API_KEY;
        this.history = this.loadHistory();
        this.currentCity = localStorage.getItem(CONFIG.STORAGE_KEYS.LAST_CITY) || "Bengaluru";
        this.particleMode = "night";
        this.particles = [];
        this.refreshTimer = null;

        this.cacheDOM();
        this.bindEvents();
        this.initParticles();
        this.renderHistoryDropdown();

        this.fetchWeatherByCity(this.currentCity, { silent: true });
        this.startAutoRefresh();
    }

    cacheDOM() {
        this.dom = {
            searchForm: document.getElementById("searchForm"),
            cityInput: document.getElementById("cityInput"),
            clearInputBtn: document.getElementById("clearInputBtn"),
            searchSubmitBtn: document.getElementById("searchSubmitBtn"),
            btnText: document.querySelector("#searchSubmitBtn .btn-text"),
            btnSpinner: document.querySelector("#searchSubmitBtn .btn-spinner"),
            historyDropdown: document.getElementById("historyDropdown"),
            historyList: document.getElementById("historyList"),
            clearHistoryBtn: document.getElementById("clearHistoryBtn"),
            quickCities: document.querySelectorAll(".chip-btn"),

            apiErrorBanner: document.getElementById("apiErrorBanner"),
            apiErrorMessage: document.getElementById("apiErrorMessage"),
            openKeyFromErrorBtn: document.getElementById("openKeyFromErrorBtn"),

            geoLocateBtn: document.getElementById("geoLocateBtn"),
            refreshBtn: document.getElementById("refreshBtn"),
            apiKeyModalBtn: document.getElementById("apiKeyModalBtn"),
            syncStatusText: document.getElementById("syncStatusText"),

            skeletonLoader: document.getElementById("skeletonLoader"),
            weatherContent: document.getElementById("weatherContent"),

            cityName: document.getElementById("cityName"),
            countryCode: document.getElementById("countryCode"),
            localDateTime: document.getElementById("localDateTime"),
            weatherConditionBadge: document.getElementById("weatherConditionBadge"),
            currentTemp: document.getElementById("currentTemp"),
            weatherDescription: document.getElementById("weatherDescription"),
            feelsLikeTemp: document.getElementById("feelsLikeTemp"),
            tempMax: document.getElementById("tempMax"),
            tempMin: document.getElementById("tempMin"),
            dynamicWeatherIcon: document.getElementById("dynamicWeatherIcon"),

            humidityValue: document.getElementById("humidityValue"),
            humidityStatus: document.getElementById("humidityStatus"),
            windSpeedValue: document.getElementById("windSpeedValue"),
            windDirection: document.getElementById("windDirection"),
            pressureValue: document.getElementById("pressureValue"),
            pressureStatus: document.getElementById("pressureStatus"),
            visibilityValue: document.getElementById("visibilityValue"),
            visibilityStatus: document.getElementById("visibilityStatus"),
            uvIndexValue: document.getElementById("uvIndexValue"),
            uvStatus: document.getElementById("uvStatus"),
            sunriseValue: document.getElementById("sunriseValue"),
            sunsetValue: document.getElementById("sunsetValue"),

            aqiBadge: document.getElementById("aqiBadge"),
            aqiIndicator: document.getElementById("aqiIndicator"),
            aqiAdvice: document.getElementById("aqiAdvice"),
            pm25Value: document.getElementById("pm25Value"),
            pm10Value: document.getElementById("pm10Value"),
            o3Value: document.getElementById("o3Value"),
            no2Value: document.getElementById("no2Value"),

            forecastGrid: document.getElementById("forecastGrid"),
            detailDayTitle: document.getElementById("detailDayTitle"),
            detailDayCondition: document.getElementById("detailDayCondition"),
            detailPop: document.getElementById("detailPop"),
            detailHumidity: document.getElementById("detailHumidity"),
            detailWind: document.getElementById("detailWind"),

            clothingAdvice: document.getElementById("clothingAdvice"),
            cloudRainAdvice: document.getElementById("cloudRainAdvice"),
            lastUpdatedText: document.getElementById("lastUpdatedText"),

            toastContainer: document.getElementById("toastContainer"),
            apiModal: document.getElementById("apiModal"),
            closeModalBtn: document.getElementById("closeModalBtn"),
            cancelModalBtn: document.getElementById("cancelModalBtn"),
            apiKeyForm: document.getElementById("apiKeyForm"),
            apiKeyInput: document.getElementById("apiKeyInput")
        };
    }

    bindEvents() {
        this.dom.searchForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const query = this.dom.cityInput.value.trim();
            if (!query) {
                this.showToast("Please enter a city name.", "error");
                this.dom.cityInput.focus();
                return;
            }
            this.dom.historyDropdown.classList.add("hidden");
            this.fetchWeatherByCity(query);
        });

        this.dom.cityInput.addEventListener("focus", () => {
            if (this.history.length > 0) {
                this.dom.historyDropdown.classList.remove("hidden");
            }
        });

        this.dom.cityInput.addEventListener("input", () => {
            this.dom.clearInputBtn.classList.toggle("hidden", this.dom.cityInput.value.trim().length === 0);
        });

        this.dom.clearInputBtn.addEventListener("click", () => {
            this.dom.cityInput.value = "";
            this.dom.clearInputBtn.classList.add("hidden");
            this.dom.cityInput.focus();
        });

        document.addEventListener("click", (e) => {
            if (!this.dom.searchForm.contains(e.target)) {
                this.dom.historyDropdown.classList.add("hidden");
            }
        });

        this.dom.clearHistoryBtn.addEventListener("click", () => {
            this.history = [];
            localStorage.removeItem(CONFIG.STORAGE_KEYS.HISTORY);
            this.renderHistoryDropdown();
            this.dom.historyDropdown.classList.add("hidden");
            this.showToast("Search history cleared.", "info");
        });

        this.dom.quickCities.forEach((btn) => {
            btn.addEventListener("click", () => {
                const city = btn.dataset.city;
                this.dom.cityInput.value = city;
                this.dom.clearInputBtn.classList.remove("hidden");
                this.fetchWeatherByCity(city);
            });
        });

        this.dom.refreshBtn.addEventListener("click", () => {
            this.dom.refreshBtn.classList.add("spinning");
            this.fetchWeatherByCity(this.currentCity).finally(() => {
                setTimeout(() => this.dom.refreshBtn.classList.remove("spinning"), 600);
            });
        });

        this.dom.geoLocateBtn.addEventListener("click", () => this.detectUserLocation());

        const openModal = () => {
            this.dom.apiKeyInput.value = this.apiKey;
            this.dom.apiModal.classList.remove("hidden");
        };
        const closeModal = () => this.dom.apiModal.classList.add("hidden");

        this.dom.apiKeyModalBtn.addEventListener("click", openModal);
        this.dom.openKeyFromErrorBtn.addEventListener("click", openModal);
        this.dom.closeModalBtn.addEventListener("click", closeModal);
        this.dom.cancelModalBtn.addEventListener("click", closeModal);

        this.dom.apiModal.addEventListener("click", (e) => {
            if (e.target === this.dom.apiModal) closeModal();
        });

        this.dom.apiKeyForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const key = this.dom.apiKeyInput.value.trim();
            if (!key) {
                this.showToast("API key cannot be empty.", "error");
                return;
            }
            this.apiKey = key;
            localStorage.setItem(CONFIG.STORAGE_KEYS.API_KEY, key);
            closeModal();
            this.showToast("API key saved. Syncing live data...", "success");
            this.fetchWeatherByCity(this.currentCity);
        });
    }

    setLoading(isLoading) {
        this.dom.searchSubmitBtn.disabled = isLoading;
        this.dom.btnText.textContent = isLoading ? "Syncing..." : "Search";
        this.dom.btnSpinner.classList.toggle("hidden", !isLoading);
        this.dom.skeletonLoader.classList.toggle("hidden", !isLoading);
        this.dom.weatherContent.classList.toggle("hidden", isLoading);
    }

    showApiError(message) {
        this.dom.apiErrorMessage.textContent = message;
        this.dom.apiErrorBanner.classList.remove("hidden");
        this.dom.syncStatusText.textContent = "API Error";
    }

    clearApiError() {
        this.dom.apiErrorBanner.classList.add("hidden");
    }

    async fetchWeatherByCity(city, options = {}) {
        const cleanCity = city.trim();
        if (!cleanCity) return;

        this.setLoading(true);
        this.clearApiError();

        try {
            const weatherRes = await fetch(
                `${CONFIG.BASE_URL}/weather?q=${encodeURIComponent(cleanCity)}&units=metric&appid=${this.apiKey}`
            );
            const weatherBody = await weatherRes.json().catch(() => ({}));

            if (!weatherRes.ok) {
                throw new Error(
                    weatherBody.message
                        ? `OpenWeatherMap (${weatherRes.status}): ${weatherBody.message}`
                        : `OpenWeatherMap HTTP ${weatherRes.status}`
                );
            }

            const { lat, lon } = weatherBody.coord;
            const [forecastRes, aqiRes] = await Promise.all([
                fetch(`${CONFIG.BASE_URL}/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${this.apiKey}`),
                fetch(`${CONFIG.BASE_URL}/air_pollution?lat=${lat}&lon=${lon}&appid=${this.apiKey}`)
            ]);

            if (!forecastRes.ok || !aqiRes.ok) {
                throw new Error("Forecast or Air Quality endpoint returned an error.");
            }

            const [forecastData, aqiData] = await Promise.all([forecastRes.json(), aqiRes.json()]);
            const normalized = this.normalizeLiveResponse(weatherBody, forecastData, aqiData);

            this.renderDashboard(normalized);
            this.saveHistory(normalized.name);
            this.dom.syncStatusText.textContent = "Live API";

            if (!options.silent) {
                this.showToast(`Live weather synced for ${normalized.name}, ${normalized.country}.`, "success");
            }
        } catch (err) {
            const msg = err.name === "TypeError"
                ? "Network request failed. Check internet connectivity."
                : err.message;
            this.showApiError(msg);
            this.showToast(msg, "error");
        } finally {
            this.setLoading(false);
        }
    }

    detectUserLocation() {
        if (!navigator.geolocation) {
            this.showToast("Geolocation is not supported in this browser.", "error");
            return;
        }

        this.showToast("Requesting device location...", "info");
        navigator.geolocation.getCurrentPosition(
            async (pos) => {
                const { latitude, longitude } = pos.coords;
                this.setLoading(true);
                this.clearApiError();
                try {
                    const [wRes, fRes, aRes] = await Promise.all([
                        fetch(`${CONFIG.BASE_URL}/weather?lat=${latitude}&lon=${longitude}&units=metric&appid=${this.apiKey}`),
                        fetch(`${CONFIG.BASE_URL}/forecast?lat=${latitude}&lon=${longitude}&units=metric&appid=${this.apiKey}`),
                        fetch(`${CONFIG.BASE_URL}/air_pollution?lat=${latitude}&lon=${longitude}&units=metric&appid=${this.apiKey}`)
                    ]);
                    const wData = await wRes.json();
                    if (!wRes.ok) {
                        throw new Error(wData.message || `HTTP ${wRes.status}`);
                    }
                    const [fData, aData] = await Promise.all([fRes.json(), aRes.json()]);
                    const normalized = this.normalizeLiveResponse(wData, fData, aData);
                    this.renderDashboard(normalized);
                    this.saveHistory(normalized.name);
                    this.dom.syncStatusText.textContent = "Live API";
                    this.showToast(`Synced live weather for ${normalized.name}.`, "success");
                } catch (err) {
                    this.showApiError(err.message);
                    this.showToast(err.message, "error");
                } finally {
                    this.setLoading(false);
                }
            },
            () => {
                this.showToast("Location permission denied.", "error");
            }
        );
    }

    normalizeLiveResponse(w, f, a) {
        const nowUnix = w.dt;
        const isNight = nowUnix < w.sys.sunrise || nowUnix > w.sys.sunset;
        const tzOffset = w.timezone || 0;

        const dailyMap = new Map();
        (f.list || []).forEach((item) => {
            const dateObj = new Date((item.dt + tzOffset) * 1000);
            const dayKey = dateObj.toUTCString().slice(0, 11);
            if (!dailyMap.has(dayKey)) {
                dailyMap.set(dayKey, {
                    day: dateObj.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }),
                    mins: [],
                    maxs: [],
                    pops: [],
                    humidities: [],
                    winds: [],
                    condition: item.weather[0].main,
                    desc: item.weather[0].description
                });
            }
            const entry = dailyMap.get(dayKey);
            entry.mins.push(item.main.temp_min);
            entry.maxs.push(item.main.temp_max);
            entry.pops.push(Math.round((item.pop || 0) * 100));
            entry.humidities.push(item.main.humidity);
            entry.winds.push(Math.round(item.wind.speed * 3.6));
            if (dateObj.getUTCHours() >= 11 && dateObj.getUTCHours() <= 14) {
                entry.condition = item.weather[0].main;
                entry.desc = item.weather[0].description;
            }
        });

        const forecast = Array.from(dailyMap.values())
            .slice(0, 5)
            .map((d) => ({
                day: d.day,
                condition: d.condition,
                desc: d.desc,
                min: Math.round(Math.min(...d.mins)),
                max: Math.round(Math.max(...d.maxs)),
                pop: Math.max(...d.pops),
                humidity: Math.round(d.humidities.reduce((s, v) => s + v, 0) / d.humidities.length),
                wind: Math.max(...d.winds)
            }));

        const aqiRecord = a.list && a.list[0] ? a.list[0] : { main: { aqi: 1 }, components: {} };
        const comp = aqiRecord.components || {};

        const solarProgress = isNight
            ? 0
            : Math.sin(((nowUnix - w.sys.sunrise) / Math.max(1, w.sys.sunset - w.sys.sunrise)) * Math.PI);
        const estimatedUv = Math.max(0, +(solarProgress * 9.5 * (1 - (w.clouds.all || 0) / 140)).toFixed(1));

        return {
            name: w.name,
            country: w.sys.country,
            temp: w.main.temp,
            feelsLike: w.main.feels_like,
            tempMin: w.main.temp_min,
            tempMax: w.main.temp_max,
            humidity: w.main.humidity,
            pressure: w.main.pressure,
            windSpeed: w.wind.speed,
            windDeg: w.wind.deg || 0,
            visibility: w.visibility || 10000,
            clouds: w.clouds.all || 0,
            condition: w.weather[0].main,
            description: w.weather[0].description,
            isNight,
            uv: estimatedUv,
            sunrise: this.formatCityTime(w.sys.sunrise, tzOffset),
            sunset: this.formatCityTime(w.sys.sunset, tzOffset),
            aqi: {
                index: aqiRecord.main.aqi || 1,
                pm25: comp.pm2_5 !== undefined ? +(comp.pm2_5).toFixed(1) : "--",
                pm10: comp.pm10 !== undefined ? +(comp.pm10).toFixed(1) : "--",
                o3: comp.o3 !== undefined ? +(comp.o3).toFixed(1) : "--",
                no2: comp.no2 !== undefined ? +(comp.no2).toFixed(1) : "--"
            },
            forecast
        };
    }

    formatCityTime(unixSeconds, offsetSeconds) {
        const d = new Date((unixSeconds + offsetSeconds) * 1000);
        return d.toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
            timeZone: "UTC"
        });
    }

    renderDashboard(data) {
        this.currentCity = data.name;
        localStorage.setItem(CONFIG.STORAGE_KEYS.LAST_CITY, data.name);

        this.applyWeatherTheme(data.condition, data.isNight);

        this.dom.cityName.textContent = data.name;
        this.dom.countryCode.textContent = data.country;
        this.dom.localDateTime.textContent = new Date().toLocaleDateString("en-US", {
            weekday: "long",
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
        this.dom.weatherConditionBadge.textContent = data.condition;
        this.dom.currentTemp.textContent = Math.round(data.temp);
        this.dom.weatherDescription.textContent = data.description;
        this.dom.feelsLikeTemp.textContent = `${Math.round(data.feelsLike)}°C`;
        this.dom.tempMax.textContent = `${Math.round(data.tempMax)}°`;
        this.dom.tempMin.textContent = `${Math.round(data.tempMin)}°`;
        this.dom.dynamicWeatherIcon.innerHTML = this.getWeatherSVG(data.condition, data.isNight, 112);

        this.dom.humidityValue.textContent = `${data.humidity}%`;
        this.dom.humidityStatus.textContent =
            data.humidity > 75 ? "High moisture level" : data.humidity < 35 ? "Dry air mass" : "Optimal comfort zone";

        const kmh = (data.windSpeed * 3.6).toFixed(1);
        this.dom.windSpeedValue.innerHTML = `${kmh} <small>km/h</small>`;
        this.dom.windDirection.textContent = `Direction: ${this.degToCompass(data.windDeg)} (${data.windDeg}°)`;

        this.dom.pressureValue.innerHTML = `${data.pressure} <small>hPa</small>`;
        this.dom.pressureStatus.textContent =
            data.pressure > 1018 ? "High-pressure ridge" : data.pressure < 1005 ? "Low-pressure system" : "Standard sea-level";

        const visKm = (data.visibility / 1000).toFixed(1);
        this.dom.visibilityValue.innerHTML = `${visKm} <small>km</small>`;
        this.dom.visibilityStatus.textContent = visKm >= 8 ? "Unobstructed horizon" : "Reduced atmospheric clarity";

        this.dom.uvIndexValue.textContent = data.uv;
        this.dom.uvStatus.textContent =
            data.uv >= 8 ? "Very High UV" : data.uv >= 5 ? "Moderate-High UV" : "Low solar radiation";

        this.dom.sunriseValue.textContent = data.sunrise;
        this.dom.sunsetValue.textContent = data.sunset;

        this.renderAQI(data.aqi);
        this.renderForecast(data.forecast);
        this.renderHighlights(data);
    }

    applyWeatherTheme(condition, isNight) {
        const body = document.body;
        body.classList.remove("theme-sunny", "theme-rainy", "theme-cloudy", "theme-snow", "theme-night");

        const cond = condition.toLowerCase();
        if (cond.includes("snow") || cond.includes("sleet") || cond.includes("blizzard")) {
            body.classList.add("theme-snow");
            this.particleMode = "snow";
        } else if (cond.includes("rain") || cond.includes("drizzle") || cond.includes("thunder")) {
            body.classList.add("theme-rainy");
            this.particleMode = "rain";
        } else if (isNight) {
            body.classList.add("theme-night");
            this.particleMode = "night";
        } else if (cond.includes("cloud") || cond.includes("mist") || cond.includes("fog") || cond.includes("haze")) {
            body.classList.add("theme-cloudy");
            this.particleMode = "cloud";
        } else {
            body.classList.add("theme-sunny");
            this.particleMode = "sunny";
        }
    }

    renderAQI(aqi) {
        const levels = {
            1: { label: "Good • AQI 1", cls: "aqi-good", pos: "10%", advice: "Clean ambient air quality. Ideal for outdoor activities." },
            2: { label: "Fair • AQI 2", cls: "aqi-fair", pos: "32%", advice: "Acceptable air quality for most people." },
            3: { label: "Moderate • AQI 3", cls: "aqi-mod", pos: "55%", advice: "Moderate particulates. Sensitive groups should limit exertion." },
            4: { label: "Poor • AQI 4", cls: "aqi-poor", pos: "76%", advice: "Elevated pollution levels. Reduce outdoor exposure." },
            5: { label: "Very Poor • AQI 5", cls: "aqi-poor", pos: "94%", advice: "High pollution alert. Stay indoors when possible." }
        };

        const info = levels[aqi.index] || levels[1];
        this.dom.aqiBadge.textContent = info.label;
        this.dom.aqiBadge.className = `status-badge ${info.cls}`;
        this.dom.aqiIndicator.style.left = info.pos;
        this.dom.aqiAdvice.textContent = info.advice;

        this.dom.pm25Value.innerHTML = `${aqi.pm25} <small>µg/m³</small>`;
        this.dom.pm10Value.innerHTML = `${aqi.pm10} <small>µg/m³</small>`;
        this.dom.o3Value.innerHTML = `${aqi.o3} <small>µg/m³</small>`;
        this.dom.no2Value.innerHTML = `${aqi.no2} <small>µg/m³</small>`;
    }

    renderForecast(days) {
        this.dom.forecastGrid.innerHTML = "";
        days.forEach((item, idx) => {
            const card = document.createElement("button");
            card.type = "button";
            card.className = `forecast-day-card ${idx === 0 ? "active" : ""}`;
            card.innerHTML = `
                <span class="forecast-day-name">${item.day}</span>
                <div class="forecast-icon">${this.getWeatherSVG(item.condition, false, 44)}</div>
                <div class="forecast-temps">
                    <span class="forecast-max">${item.max}°</span>
                    <span class="forecast-min">${item.min}°</span>
                </div>
                <span class="forecast-desc">${item.desc}</span>
            `;
            card.addEventListener("click", () => {
                document.querySelectorAll(".forecast-day-card").forEach((c) => c.classList.remove("active"));
                card.classList.add("active");
                this.selectForecastDay(item);
            });
            this.dom.forecastGrid.appendChild(card);
        });

        if (days[0]) this.selectForecastDay(days[0]);
    }

    selectForecastDay(dayItem) {
        this.dom.detailDayTitle.textContent = `${dayItem.day} Forecast Breakdown`;
        this.dom.detailDayCondition.textContent = dayItem.desc;
        this.dom.detailPop.textContent = `${dayItem.pop}%`;
        this.dom.detailHumidity.textContent = `${dayItem.humidity}%`;
        this.dom.detailWind.textContent = `${dayItem.wind} km/h`;
    }

    renderHighlights(data) {
        const temp = Math.round(data.temp);
        if (temp <= 8) {
            this.dom.clothingAdvice.textContent = "Thermal layers and an insulated jacket recommended.";
        } else if (temp >= 29) {
            this.dom.clothingAdvice.textContent = "Breathable light clothing and regular hydration recommended.";
        } else {
            this.dom.clothingAdvice.textContent = "Light comfortable layers suitable for current conditions.";
        }

        this.dom.cloudRainAdvice.textContent = `Cloud cover at ${data.clouds}%. ${
            data.condition.toLowerCase().includes("rain")
                ? "Active rain/showers reported in current observation."
                : "No active rainfall reported in current observation."
        }`;

        const syncedAt = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        this.dom.lastUpdatedText.textContent = `Synced at ${syncedAt} • Auto-refresh every 10 minutes.`;
    }

    degToCompass(deg) {
        const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
        return dirs[Math.round(deg / 45) % 8];
    }

    getWeatherSVG(condition, isNight, size = 100) {
        const cond = condition.toLowerCase();
        if (cond.includes("snow")) {
            return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none">
                <path d="M18 42h28a10 10 0 0 0 1.5-19.88A14 14 0 0 0 20.3 18.5 11 11 0 0 0 18 42Z" fill="#E0F2FE"/>
                <circle cx="24" cy="50" r="2.5" fill="#BAE6FD"/><circle cx="33" cy="54" r="2.5" fill="#FFFFFF"/><circle cx="42" cy="49" r="2.5" fill="#BAE6FD"/>
            </svg>`;
        }
        if (cond.includes("rain") || cond.includes("drizzle") || cond.includes("thunder")) {
            return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none">
                <path d="M18 40h28a10 10 0 0 0 1.5-19.88A14 14 0 0 0 20.3 16.5 11 11 0 0 0 18 40Z" fill="#94A3B8"/>
                <line x1="24" y1="45" x2="21" y2="54" stroke="#22D3EE" stroke-width="3" stroke-linecap="round"/>
                <line x1="33" y1="45" x2="30" y2="56" stroke="#38BDF8" stroke-width="3" stroke-linecap="round"/>
                <line x1="42" y1="45" x2="39" y2="54" stroke="#22D3EE" stroke-width="3" stroke-linecap="round"/>
            </svg>`;
        }
        if (cond.includes("cloud") || cond.includes("mist") || cond.includes("fog")) {
            return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none">
                <circle cx="24" cy="24" r="10" fill="#FBBF24" opacity="0.9"/>
                <path d="M20 46h26a10 10 0 0 0 1.4-19.9A13.5 13.5 0 0 0 21.5 23 10.5 10.5 0 0 0 20 46Z" fill="#F1F5F9"/>
            </svg>`;
        }
        if (isNight) {
            return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none">
                <path d="M38 14a18 18 0 1 0 14 29.2A16 16 0 0 1 38 14Z" fill="#38BDF8"/>
                <circle cx="47" cy="18" r="2" fill="#FDE047"/><circle cx="52" cy="26" r="1.5" fill="#E0F2FE"/>
            </svg>`;
        }
        return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none">
            <circle cx="32" cy="32" r="14" fill="#FBBF24"/>
            <g stroke="#F59E0B" stroke-width="3.5" stroke-linecap="round">
                <line x1="32" y1="8" x2="32" y2="13"/><line x1="32" y1="51" x2="32" y2="56"/>
                <line x1="8" y1="32" x2="13" y2="32"/><line x1="51" y1="32" x2="56" y2="32"/>
                <line x1="15" y1="15" x2="19" y2="19"/><line x1="45" y1="45" x2="49" y2="49"/>
                <line x1="49" y1="15" x2="45" y2="19"/><line x1="19" y1="45" x2="15" y2="49"/>
            </g>
        </svg>`;
    }

    loadHistory() {
        try {
            const raw = localStorage.getItem(CONFIG.STORAGE_KEYS.HISTORY);
            return raw ? JSON.parse(raw) : [];
        } catch {
            return [];
        }
    }

    saveHistory(city) {
        const filtered = this.history.filter((c) => c.toLowerCase() !== city.toLowerCase());
        this.history = [city, ...filtered].slice(0, CONFIG.MAX_HISTORY);
        localStorage.setItem(CONFIG.STORAGE_KEYS.HISTORY, JSON.stringify(this.history));
        this.renderHistoryDropdown();
    }

    renderHistoryDropdown() {
        this.dom.historyList.innerHTML = "";
        this.history.forEach((city) => {
            const li = document.createElement("li");
            li.className = "history-item";
            li.innerHTML = `<span>${city}</span><small>Search</small>`;
            li.addEventListener("click", () => {
                this.dom.cityInput.value = city;
                this.dom.clearInputBtn.classList.remove("hidden");
                this.dom.historyDropdown.classList.add("hidden");
                this.fetchWeatherByCity(city);
            });
            this.dom.historyList.appendChild(li);
        });
    }

    startAutoRefresh() {
        if (this.refreshTimer) clearInterval(this.refreshTimer);
        this.refreshTimer = setInterval(() => {
            this.fetchWeatherByCity(this.currentCity, { silent: true });
        }, CONFIG.AUTO_REFRESH_MS);
    }

    showToast(message, type = "info") {
        const toast = document.createElement("div");
        toast.className = `toast ${type}`;
        toast.textContent = message;
        this.dom.toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = "0";
            toast.style.transition = "opacity 0.25s ease";
            setTimeout(() => toast.remove(), 250);
        }, 4200);
    }

    initParticles() {
        const canvas = document.getElementById("weatherParticles");
        if (!canvas) return;
        const ctx = canvas.getContext("2d");

        const resize = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        };
        resize();
        window.addEventListener("resize", resize);

        this.particles = Array.from({ length: 50 }, () => ({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            r: Math.random() * 2.2 + 0.8,
            speedY: Math.random() * 1.3 + 0.4,
            speedX: (Math.random() - 0.5) * 0.5,
            alpha: Math.random() * 0.5 + 0.2
        }));

        const animate = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            this.particles.forEach((p) => {
                ctx.beginPath();
                if (this.particleMode === "rain") {
                    ctx.strokeStyle = `rgba(56, 189, 248, ${p.alpha})`;
                    ctx.lineWidth = 1.4;
                    ctx.moveTo(p.x, p.y);
                    ctx.lineTo(p.x - 2, p.y + 14);
                    ctx.stroke();
                    p.y += p.speedY * 5.5;
                    p.x -= 0.8;
                } else if (this.particleMode === "snow") {
                    ctx.fillStyle = `rgba(240, 249, 255, ${p.alpha + 0.2})`;
                    ctx.arc(p.x, p.y, p.r * 1.4, 0, Math.PI * 2);
                    ctx.fill();
                    p.y += p.speedY * 1.1;
                    p.x += Math.sin(p.y * 0.02) * 0.6;
                } else if (this.particleMode === "sunny") {
                    ctx.fillStyle = `rgba(251, 191, 36, ${p.alpha * 0.7})`;
                    ctx.arc(p.x, p.y, p.r * 1.4, 0, Math.PI * 2);
                    ctx.fill();
                    p.y -= p.speedY * 0.4;
                } else {
                    ctx.fillStyle = `rgba(56, 189, 248, ${p.alpha})`;
                    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                    ctx.fill();
                    p.y -= p.speedY * 0.25;
                }

                if (p.y > canvas.height + 15) p.y = -10;
                if (p.y < -15) p.y = canvas.height + 10;
                if (p.x > canvas.width + 15) p.x = -10;
                if (p.x < -15) p.x = canvas.width + 10;
            });
            requestAnimationFrame(animate);
        };
        animate();
    }
}

document.addEventListener("DOMContentLoaded", () => {
    window.atmosAIApp = new AtmosAITelemetryApp();
});