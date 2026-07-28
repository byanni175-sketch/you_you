// 전국 주요 동네 좌표 데이터 딕셔너리
const REGIONS = [
    { name: "양산시 물금읍", lat: 35.309, lon: 128.998 },
    { name: "부산광역시", lat: 35.18, lon: 129.08 },
    { name: "경상남도 함양군", lat: 35.52, lon: 127.725 },
    { name: "서울특별시", lat: 37.566, lon: 126.978 },
    { name: "인천광역시", lat: 37.456, lon: 126.705 },
    { name: "대구광역시", lat: 35.871, lon: 128.601 },
    { name: "광주광역시", lat: 35.159, lon: 126.852 },
    { name: "대전광역시", lat: 36.35, lon: 127.385 },
    { name: "울산광역시", lat: 35.538, lon: 129.311 },
    { name: "세종특별자치시", lat: 36.48, lon: 127.289 },
    { name: "제주특별자치도", lat: 33.499, lon: 126.531 }
];

// 기상 정보(WMO code) 해석 헬퍼 객체
const WEATHER_CODES = {
    0: { desc: "맑음", icon: "fa-solid fa-sun", color: "#f59e0b" },
    1: { desc: "대체로 맑음", icon: "fa-solid fa-cloud-sun", color: "#f59e0b" },
    2: { desc: "구름 조금", icon: "fa-solid fa-cloud-sun", color: "#cbd5e1" },
    3: { desc: "흐림", icon: "fa-solid fa-cloud", color: "#94a3b8" },
    45: { desc: "안개", icon: "fa-solid fa-smog", color: "#64748b" },
    48: { desc: "안개", icon: "fa-solid fa-smog", color: "#64748b" },
    51: { desc: "이슬비", icon: "fa-solid fa-cloud-rain", color: "#60a5fa" },
    53: { desc: "이슬비", icon: "fa-solid fa-cloud-rain", color: "#60a5fa" },
    55: { desc: "이슬비", icon: "fa-solid fa-cloud-rain", color: "#60a5fa" },
    61: { desc: "약한 비", icon: "fa-solid fa-cloud-showers-heavy", color: "#3b82f6" },
    63: { desc: "비", icon: "fa-solid fa-cloud-showers-water", color: "#2563eb" },
    65: { desc: "강한 비", icon: "fa-solid fa-cloud-showers-water", color: "#1d4ed8" },
    71: { desc: "약한 눈", icon: "fa-solid fa-snowflake", color: "#93c5fd" },
    73: { desc: "눈", icon: "fa-solid fa-snowflake", color: "#bfdbfe" },
    75: { desc: "강한 눈", icon: "fa-solid fa-snowflake", color: "#eff6ff" },
    77: { desc: "싸락눈", icon: "fa-solid fa-snowflake", color: "#bfdbfe" },
    80: { desc: "소나기", icon: "fa-solid fa-cloud-showers-heavy", color: "#3b82f6" },
    81: { desc: "소나기", icon: "fa-solid fa-cloud-showers-heavy", color: "#2563eb" },
    82: { desc: "강한 소나기", icon: "fa-solid fa-cloud-showers-heavy", color: "#1d4ed8" },
    85: { desc: "눈 소나기", icon: "fa-solid fa-cloud-meatball", color: "#bfdbfe" },
    86: { desc: "강한 눈 소나기", icon: "fa-solid fa-cloud-meatball", color: "#eff6ff" },
    95: { desc: "뇌우", icon: "fa-solid fa-cloud-bolt", color: "#f59e0b" },
    96: { desc: "뇌우 및 우박", icon: "fa-solid fa-cloud-bolt", color: "#f59e0b" },
    99: { desc: "강한 뇌우 및 우박", icon: "fa-solid fa-cloud-bolt", color: "#ef4444" }
};

// State 상태 관리
let state = {
    currentRegion: { name: "양산시 물금읍", lat: 35.309, lon: 128.998 },
    favorites: [],
    settings: {
        priority: "favorite" // "favorite" (관심지역 우선) or "default" (물금읍 항상 우선)
    }
};

// Leaflet 지도 인스턴스 및 마커 레퍼런스
let mapInstance = null;
let activeMarker = null;
let favoriteMarkersGroup = null;

// DOM Elements
const searchInput = document.getElementById("searchInput");
const autocompleteList = document.getElementById("autocompleteList");
const dropdownTriggerBtn = document.getElementById("dropdownTriggerBtn");
const dropdownMenu = document.getElementById("dropdownMenu");
const favoriteList = document.getElementById("favoriteList");
const currentRegionName = document.getElementById("currentRegionName");
const mainWeatherCard = document.getElementById("mainWeatherCard");
const cardLoading = document.getElementById("cardLoading");
const cardContent = document.getElementById("cardContent");
const weatherLocation = document.getElementById("weatherLocation");
const favoriteToggleBtn = document.getElementById("favoriteToggleBtn");
const updateTime = document.getElementById("updateTime");
const currentTemp = document.getElementById("currentTemp");
const weatherDesc = document.getElementById("weatherDesc");
const sensoryTemp = document.getElementById("sensoryTemp");
const humidity = document.getElementById("humidity");
const windSpeed = document.getElementById("windSpeed");
const precipitationProbability = document.getElementById("precipitationProbability");
const weatherIconWrapper = document.getElementById("weatherIconWrapper");
const forecastGrid = document.getElementById("forecastGrid");
const warningBanner = document.getElementById("warningBanner");
const closeBannerBtn = document.getElementById("closeBannerBtn");
const settingsBtn = document.getElementById("settingsBtn");
const settingsModal = document.getElementById("settingsModal");
const closeSettingsBtn = document.getElementById("closeSettingsBtn");
const priorityFavorite = document.getElementById("priorityFavorite");
const priorityDefault = document.getElementById("priorityDefault");
const saveSettingsBtn = document.getElementById("saveSettingsBtn");

// 초기 실행 함수
function init() {
    loadLocalStorage();
    setupEventListeners();
    initMap();
    applySettingsAndLoadWeather();
    renderFavorites();
}

// Leaflet 지도 초기화
function initMap() {
    // 맵 컨테이너 초기화 (한국 중심부로 초기 줌 세팅)
    mapInstance = L.map('map', {
        zoomControl: false // UI 우측 줌 컨트롤 비활성화 (모던 테마 유지)
    }).setView([35.309, 128.998], 7);

    // CartoDB Dark Matter 어두운 타일 추가
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 20
    }).addTo(mapInstance);

    // 관심지역 마커 그룹 생성
    favoriteMarkersGroup = L.layerGroup().addTo(mapInstance);
}

// 로컬 스토리지 데이터 로드
function loadLocalStorage() {
    const cachedFavs = localStorage.getItem("weather_favorites");
    if (cachedFavs) {
        state.favorites = JSON.parse(cachedFavs);
    } else {
        // 기본 관심지역 초기화 리스트 (양산시 물금읍, 부산광역시, 경상남도 함양군)
        state.favorites = [
            { name: "양산시 물금읍", lat: 35.309, lon: 128.998 },
            { name: "부산광역시", lat: 35.18, lon: 129.08 },
            { name: "경상남도 함양군", lat: 35.52, lon: 127.725 }
        ];
        saveFavorites();
    }

    const cachedSettings = localStorage.getItem("weather_settings");
    if (cachedSettings) {
        state.settings = JSON.parse(cachedSettings);
    }
}

// 관심지역 로컬 스토리지 저장
function saveFavorites() {
    localStorage.setItem("weather_favorites", JSON.stringify(state.favorites));
}

// 설정 로컬 스토리지 저장
function saveSettings() {
    localStorage.setItem("weather_settings", JSON.stringify(state.settings));
}

// 설정 적용 및 날씨 로드
function applySettingsAndLoadWeather() {
    if (state.settings.priority === "favorite" && state.favorites.length > 0) {
        state.currentRegion = state.favorites[0];
    } else {
        // 물금읍 기본
        state.currentRegion = { name: "양산시 물금읍", lat: 35.309, lon: 128.998 };
    }
    currentRegionName.textContent = state.currentRegion.name;
    fetchWeatherData(state.currentRegion);
}

// 이벤트 리스너 바인딩
function setupEventListeners() {
    // 검색창 자동완성
    searchInput.addEventListener("input", handleSearchInput);
    document.addEventListener("click", (e) => {
        if (!searchInput.contains(e.target) && !autocompleteList.contains(e.target)) {
            autocompleteList.innerHTML = "";
        }
        if (!dropdownTriggerBtn.contains(e.target) && !dropdownMenu.contains(e.target)) {
            dropdownMenu.classList.remove("show");
        }
    });

    // 드롭다운 토글
    dropdownTriggerBtn.addEventListener("click", () => {
        dropdownMenu.classList.toggle("show");
    });

    // 즐겨찾기 별표 토글 버튼
    favoriteToggleBtn.addEventListener("click", toggleFavoriteStatus);

    // 알림 배너 닫기
    closeBannerBtn.addEventListener("click", () => {
        warningBanner.style.display = "none";
    });

    // 설정 모달 토글
    settingsBtn.addEventListener("click", openSettings);
    closeSettingsBtn.addEventListener("click", closeSettings);
    saveSettingsBtn.addEventListener("click", handleSaveSettings);
}

// 설정 모달 열기
function openSettings() {
    if (state.settings.priority === "favorite") {
        priorityFavorite.checked = true;
    } else {
        priorityDefault.checked = true;
    }
    settingsModal.classList.remove("hidden");
}

// 설정 모달 닫기
function closeSettings() {
    settingsModal.classList.add("hidden");
}

// 설정 저장 처리
function handleSaveSettings() {
    state.settings.priority = priorityFavorite.checked ? "favorite" : "default";
    saveSettings();
    closeSettings();
    applySettingsAndLoadWeather();
}

// 검색 입력어 핸들러
function handleSearchInput(e) {
    const value = e.target.value.trim();
    if (!value) {
        autocompleteList.innerHTML = "";
        return;
    }

    // 이름 일치 지역 필터링
    const matches = REGIONS.filter(region => region.name.toLowerCase().includes(value.toLowerCase()));
    
    // 만약 고정 목록에 없으면 주소 기반 검색 시뮬레이션용 가상 지역 추가 가능
    if (matches.length === 0 && value.length >= 2) {
        // 임의 검색 지원 (예: 사용자가 자유롭게 검색할 때)
        matches.push({ name: `검색어: ${value}`, lat: 35.309, lon: 128.998, isSearchVirtual: true, searchVal: value });
    }

    renderAutocomplete(matches);
}

// 자동완성 렌더링
function renderAutocomplete(matches) {
    autocompleteList.innerHTML = "";
    matches.forEach(match => {
        const li = document.createElement("li");
        li.textContent = match.name;
        li.addEventListener("click", () => {
            if (match.isSearchVirtual) {
                // 가상 검색지역인 경우 기본 좌표로 조회하되 양산시 물금읍 이름이나 임의 이름 부여
                selectRegion({ name: match.searchVal, lat: 35.309, lon: 128.998 });
            } else {
                selectRegion(match);
            }
            autocompleteList.innerHTML = "";
            searchInput.value = "";
        });
        autocompleteList.appendChild(li);
    });
}

// 지역 선택 처리
function selectRegion(region) {
    state.currentRegion = region;
    currentRegionName.textContent = region.name;
    
    // 지도 중심 부드럽게 이동 및 마커 업데이트
    if (mapInstance) {
        mapInstance.flyTo([region.lat, region.lon], 11, {
            animate: true,
            duration: 1.5
        });

        // 기존 액티브 마커 있으면 제거
        if (activeMarker) {
            mapInstance.removeLayer(activeMarker);
        }

        // 새로운 날씨 조회 지역 마커 추가 (펄스 이펙트 파란색 아이콘 스타일 매핑 등)
        activeMarker = L.marker([region.lat, region.lon]).addTo(mapInstance)
            .bindPopup(`<b>${region.name}</b><br>현재 보고있는 지역`)
            .openPopup();
    }

    fetchWeatherData(region);
}

// 날씨 정보 API 가져오기
async function fetchWeatherData(region) {
    cardLoading.classList.remove("hidden");
    cardContent.classList.add("hidden");

    try {
        const response = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${region.lat}&longitude=${region.lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FSeoul`);
        const data = await response.json();
        
        if (data && data.current) {
            renderCurrentWeather(data.current, region.name);
            renderForecast(data.daily);
        }
    } catch (err) {
        console.error("날씨 정보 API 호출 에러: ", err);
        alert("날씨 정보를 불러오는 중에 오류가 발생했습니다.");
    } finally {
        cardLoading.classList.add("hidden");
        cardContent.classList.remove("hidden");
    }
}

// 현재 날씨 UI 렌더링
function renderCurrentWeather(current, name) {
    weatherLocation.textContent = name;
    
    // 관심지역 별표 상태 동기화
    const isFav = state.favorites.some(fav => fav.name === name);
    if (isFav) {
        favoriteToggleBtn.innerHTML = '<i class="fa-solid fa-star star-icon"></i>';
    } else {
        favoriteToggleBtn.innerHTML = '<i class="fa-regular fa-star star-icon"></i>';
    }

    // 시간 포맷
    const now = new Date();
    const formattedTime = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')} ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
    updateTime.textContent = `업데이트: ${formattedTime}`;

    // 기온 및 상태
    currentTemp.textContent = `${current.temperature_2m.toFixed(1)}°`;
    
    const weatherInfo = WEATHER_CODES[current.weather_code] || { desc: "맑음", icon: "fa-solid fa-sun", color: "#f59e0b" };
    weatherDesc.textContent = weatherInfo.desc;
    
    // 체감온도 38도 육박 특보 감안하여 Open-Meteo 상 상단 값도 함께 렌더링
    sensoryTemp.textContent = `${current.apparent_temperature.toFixed(1)}°C`;
    humidity.textContent = `${current.relative_humidity_2m}%`;
    windSpeed.textContent = `${current.wind_speed_10m.toFixed(1)} m/s`;
    precipitationProbability.textContent = `${current.precipitation.toFixed(1)} mm`;

    // 날씨 아이콘 설정
    weatherIconWrapper.innerHTML = `<i class="${weatherInfo.icon}"></i>`;
    weatherIconWrapper.querySelector('i').style.color = weatherInfo.color;
    weatherIconWrapper.style.filter = `drop-shadow(0 0 15px ${weatherInfo.color}80)`;
}

// 주간 예보 UI 렌더링
function renderForecast(daily) {
    forecastGrid.innerHTML = "";
    
    const days = ["일", "월", "화", "수", "목", "금", "토"];
    const now = new Date();

    // 향후 5일간의 데이터 렌더링
    for (let i = 0; i < 5; i++) {
        const forecastDate = new Date();
        forecastDate.setDate(now.getDate() + i);
        const dayLabel = i === 0 ? "오늘" : days[forecastDate.getDay()];
        
        const code = daily.weather_code[i];
        const weatherInfo = WEATHER_CODES[code] || { desc: "맑음", icon: "fa-solid fa-sun", color: "#f59e0b" };
        const maxTemp = daily.temperature_2m_max[i].toFixed(0);
        const minTemp = daily.temperature_2m_min[i].toFixed(0);

        const item = document.createElement("div");
        item.className = "forecast-item";
        item.innerHTML = `
            <span class="forecast-day">${dayLabel}</span>
            <div class="forecast-weather">
                <i class="${weatherInfo.icon} forecast-icon" style="color: ${weatherInfo.color}"></i>
                <span class="forecast-desc">${weatherInfo.desc}</span>
            </div>
            <div class="forecast-temps">
                <span class="temp-max">${maxTemp}°</span>
                <span class="temp-min">${minTemp}°</span>
            </div>
        `;
        forecastGrid.appendChild(item);
    }
}

// 관심지역 별표 토글 함수
function toggleFavoriteStatus() {
    const name = state.currentRegion.name;
    const index = state.favorites.findIndex(fav => fav.name === name);

    if (index > -1) {
        // 이미 관심지역에 있으면 제거
        state.favorites.splice(index, 1);
        favoriteToggleBtn.innerHTML = '<i class="fa-regular fa-star star-icon"></i>';
    } else {
        // 관심지역 제한 10개 검사
        if (state.favorites.length >= 10) {
            alert("관심지역은 최대 10개소까지 등록이 가능합니다.");
            return;
        }
        state.favorites.push(state.currentRegion);
        favoriteToggleBtn.innerHTML = '<i class="fa-solid fa-star star-icon"></i>';
    }

    saveFavorites();
    renderFavorites();
}

// 관심지역 리스트 드롭다운 렌더링
function renderFavorites() {
    favoriteList.innerHTML = "";
    
    // 기존 지도 즐겨찾기 마커들 비우기
    if (favoriteMarkersGroup) {
        favoriteMarkersGroup.clearLayers();
    }
    
    if (state.favorites.length === 0) {
        const li = document.createElement("li");
        li.style.padding = "15px";
        li.style.textAlign = "center";
        li.style.color = "var(--text-secondary)";
        li.style.fontSize = "0.85rem";
        li.textContent = "등록된 관심지역이 없습니다.";
        favoriteList.appendChild(li);
        return;
    }

    state.favorites.forEach((fav, idx) => {
        // 지도 상에 즐겨찾기 별 마커 추가
        if (favoriteMarkersGroup) {
            // 커스텀 별표 스타일 마커 아이콘 생성 (HTML을 활용한 스타일 적용 가능)
            const starIcon = L.divIcon({
                html: '<i class="fa-solid fa-star" style="color: #f59e0b; font-size: 1.2rem; filter: drop-shadow(0 0 5px rgba(245,158,11,0.6));"></i>',
                className: 'custom-fav-marker',
                iconSize: [20, 20],
                iconAnchor: [10, 10]
            });
            
            L.marker([fav.lat, fav.lon], { icon: starIcon })
                .addTo(favoriteMarkersGroup)
                .bindPopup(`<b>${fav.name}</b><br>관심지역`);
        }

        const li = document.createElement("li");
        li.className = "favorite-item";
        
        const nameSpan = document.createElement("span");
        nameSpan.className = "favorite-item-name";
        nameSpan.textContent = fav.name;
        nameSpan.addEventListener("click", () => {
            selectRegion(fav);
            dropdownMenu.classList.remove("show");
        });

        const deleteBtn = document.createElement("button");
        deleteBtn.className = "delete-fav-btn";
        deleteBtn.innerHTML = '<i class="fa-solid fa-trash-can"></i>';
        deleteBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            removeFavorite(idx);
        });

        li.appendChild(nameSpan);
        li.appendChild(deleteBtn);
        favoriteList.appendChild(li);
    });
}

// 관심지역 삭제 함수
function removeFavorite(index) {
    const deletedFav = state.favorites[index];
    state.favorites.splice(index, 1);
    saveFavorites();
    renderFavorites();

    // 만약 지운 관심지역이 현재 보고 있는 지역이면 별표 상태 업데이트
    if (state.currentRegion.name === deletedFav.name) {
        favoriteToggleBtn.innerHTML = '<i class="fa-regular fa-star star-icon"></i>';
    }
}

// 초기화 호출
window.addEventListener("DOMContentLoaded", () => {
    init();
    
    // Service Worker 등록 (PWA 안드로이드 지원)
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('sw.js')
            .then(reg => console.log('서비스 워커가 성공적으로 등록되었습니다.', reg))
            .catch(err => console.error('서비스 워커 등록 실패:', err));
    }
});
