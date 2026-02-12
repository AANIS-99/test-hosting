import { LocationManager } from './location.js';
import { PrayerTimesService } from './prayer-times.js';
import { NotificationManager } from './notifications.js';
import { QiblaCompass } from './qibla.js';

class App {
    constructor() {
        this.locationManager = new LocationManager();
        this.prayerService = new PrayerTimesService();
        this.notificationManager = new NotificationManager();
        this.qiblaCompass = new QiblaCompass();

        this.monthData = null; // Store full month data
        this.currentView = 'daily'; // 'daily' or 'weekly'

        this.ui = {
            city: document.getElementById('city-name'),
            date: document.getElementById('hijri-date'),
            nextPrayerName: document.getElementById('next-prayer-name'),
            countdown: document.getElementById('countdown'),
            prayerList: document.getElementById('prayer-list'),
            weeklySection: document.getElementById('weekly-view'),
            weeklyContainer: document.getElementById('weekly-table-container'),
            viewToggleBtn: document.getElementById('view-toggle-btn'),
            settingsBtn: document.getElementById('settings-btn'),
            settingsModal: document.getElementById('settings-modal'),
            closeSettings: document.getElementById('close-settings'),
            calcMethod: document.getElementById('calc-method'),
            manualCity: document.getElementById('manual-city'),
            manualCountry: document.getElementById('manual-country'),
            updateLocBtn: document.getElementById('update-location-btn'),
            notifToggle: document.getElementById('enable-notifications'),
            adhanToggle: document.getElementById('enable-adhan')
        };

        this.init();
    }

    async init() {
        this.setupEventListeners();
        this.loadSettings();

        try {
            const location = await this.locationManager.getLocation();
            this.updateLocationUI(location);
            this.qiblaCompass.start(location);
            await this.refreshPrayerTimes(location);
        } catch (error) {
            console.error("Init error:", error);
            this.ui.city.textContent = "Location Error";
            this.ui.city.onclick = () => this.ui.settingsModal.classList.add('visible');
        }

        // Update countdown every second
        setInterval(() => this.updateCountdown(), 1000);
    }

    setupEventListeners() {
        this.ui.settingsBtn.addEventListener('click', () => {
            this.ui.settingsModal.classList.add('visible');
        });

        this.ui.closeSettings.addEventListener('click', () => {
            this.ui.settingsModal.classList.remove('visible');
        });

        this.ui.settingsModal.addEventListener('click', (e) => {
            if (e.target === this.ui.settingsModal) {
                this.ui.settingsModal.classList.remove('visible');
            }
        });

        this.ui.updateLocBtn.addEventListener('click', async () => {
            const city = this.ui.manualCity.value;
            const country = this.ui.manualCountry.value;
            if (city && country) {
                this.locationManager.setManualLocation(city, country);
                this.ui.settingsModal.classList.remove('visible');
                window.location.reload();
            }
        });

        this.ui.calcMethod.addEventListener('change', (e) => {
            this.prayerService.setMethod(e.target.value);
            window.location.reload();
        });

        this.ui.notifToggle.addEventListener('change', (e) => {
            this.notificationManager.toggleNotifications(e.target.checked);
        });

        this.ui.adhanToggle.addEventListener('change', (e) => {
            this.notificationManager.toggleAdhan(e.target.checked);
        });

        // Toggle View Listener
        if (this.ui.viewToggleBtn) {
            this.ui.viewToggleBtn.addEventListener('click', () => this.toggleView());
        }
    }

    loadSettings() {
        this.ui.calcMethod.value = this.prayerService.method;
        this.ui.notifToggle.checked = this.notificationManager.enabled;
        this.ui.adhanToggle.checked = this.notificationManager.adhanEnabled;

        if (this.locationManager.manualMode) {
            this.ui.manualCity.value = this.locationManager.city;
            this.ui.manualCountry.value = this.locationManager.country;
        }
    }

    toggleView() {
        if (this.currentView === 'daily') {
            this.currentView = 'weekly';
            this.ui.prayerList.classList.add('hidden');
            this.ui.weeklySection.classList.remove('hidden');
            this.ui.viewToggleBtn.textContent = "Show Daily View";
            this.renderWeeklyView();
        } else {
            this.currentView = 'daily';
            this.ui.weeklySection.classList.add('hidden');
            this.ui.prayerList.classList.remove('hidden');
            this.ui.viewToggleBtn.textContent = "Show Weekly View";
        }
    }

    updateLocationUI(location) {
        if (location.type === 'city') {
            this.ui.city.textContent = `${location.city}, ${location.country}`;
        } else {
            this.ui.city.textContent = "My Location";
        }
    }

    async refreshPrayerTimes(location) {
        // Now returns array of days for the month
        const data = await this.prayerService.getPrayerTimes(location);
        if (!data) return;

        this.monthData = data;

        const todayDateObj = this.prayerService.getTodayDate(this.monthData);
        const todayTimings = this.prayerService.getTodayPrayers(this.monthData);

        if (todayDateObj && todayTimings) {
            this.updateHijriDate(todayDateObj.hijri);
            this.renderPrayerList(todayTimings);
            this.currentTimings = todayTimings; // For countdown
            this.updateCountdown();
        }
    }

    updateHijriDate(hijri) {
        this.ui.date.textContent = `${hijri.day} ${hijri.month.en} ${hijri.year}`;
    }

    renderPrayerList(timings) {
        this.ui.prayerList.innerHTML = '';
        const prayers = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

        prayers.forEach(name => {
            // API returns "HH:MM (TZ)", we split to get HH:MM
            let timeRaw = timings[name];
            const time = timeRaw.split(' ')[0];

            const div = document.createElement('div');
            div.className = 'prayer-item';
            div.id = `prayer-${name}`;
            div.innerHTML = `
                <span class="name">${name}</span>
                <span class="time">${this.formatTime(time)}</span>
            `;
            this.ui.prayerList.appendChild(div);

            // Schedule notification (if enabled) - passing cleaned time
            if (name !== 'Sunrise') {
                this.notificationManager.scheduleReminder(name, time);
            }
        });
    }

    renderWeeklyView() {
        if (!this.monthData) return;
        this.ui.weeklyContainer.innerHTML = '';

        const weekData = this.prayerService.getWeekPrayers(this.monthData);
        const prayers = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

        // Create Header Row
        const headerRow = document.createElement('div');
        headerRow.className = 'weekly-row header';
        headerRow.innerHTML = `<div>Date</div>` + prayers.map(p => `<div>${p}</div>`).join('');
        this.ui.weeklyContainer.appendChild(headerRow);

        weekData.forEach(day => {
            const date = day.date.gregorian.date; // DD-MM-YYYY
            // Simple date format: DD/MM
            const dateShort = date.split('-').slice(0, 2).join('/');

            const row = document.createElement('div');
            row.className = 'weekly-row';

            // Highlight today
            if (day.date.readable === new Date().toDateString()) { // Approximate check, or check numeric date
                // logic: day.date.gregorian.day matches today?
                if (parseInt(day.date.gregorian.day) === new Date().getDate()) {
                    row.classList.add('today-highlight');
                }
            }

            let html = `<div>${dateShort}</div>`;
            prayers.forEach(p => {
                let t = day.timings[p].split(' ')[0]; // Remove timezone
                html += `<div>${t}</div>`;
            });
            row.innerHTML = html;
            this.ui.weeklyContainer.appendChild(row);
        });
    }

    formatTime(time24) {
        const [hours, mins] = time24.split(':').map(Number);
        const ampm = hours >= 12 ? 'PM' : 'AM';
        const hours12 = hours % 12 || 12;
        return `${hours12}:${mins.toString().padStart(2, '0')} ${ampm}`;
    }

    updateCountdown() {
        if (!this.currentTimings) return;

        const next = this.prayerService.getNextPrayer(this.currentTimings);
        if (!next) return;

        this.ui.nextPrayerName.textContent = next.name;

        // Highlight active prayer in Daily View
        if (this.currentView === 'daily') {
            document.querySelectorAll('.prayer-item').forEach(el => el.classList.remove('active'));
            const activeEl = document.getElementById(`prayer-${next.name}`);
            if (activeEl) activeEl.classList.add('active');
        }

        // Countdown Logic
        const now = new Date();
        const diff = next.time - now;

        if (diff <= 0) {
            this.ui.countdown.textContent = "00:00:00";
            return;
        }

        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);

        this.ui.countdown.textContent =
            `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

        // Jumu'ah Reminder Check
        if (now.getDay() === 5 && next.name === 'Dhuhr' && hours < 1) {
            const reminder = document.getElementById('jumuah-reminder');
            if (!reminder) {
                const msg = document.createElement('div');
                msg.id = 'jumuah-reminder';
                msg.className = 'jumuah-alert';
                msg.textContent = "Jumu'ah is approaching.";
                this.ui.nextPrayerName.parentNode.appendChild(msg);
            }
        }
    }
}

// Start App
window.app = new App();
