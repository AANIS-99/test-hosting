export class NotificationManager {
    constructor() {
        this.enabled = localStorage.getItem('notificationsEnabled') === 'true';
        this.adhanEnabled = localStorage.getItem('adhanEnabled') === 'true';
        this.permission = Notification.permission;

        // Audio element for Adhan
        this.audio = new Audio('assets/audio/adhan.mp3'); // Placeholder path
    }

    async requestPermission() {
        if (!('Notification' in window)) {
            console.warn('This browser does not support desktop notification');
            return false;
        }

        const permission = await Notification.requestPermission();
        this.permission = permission;
        return permission === 'granted';
    }

    toggleNotifications(state) {
        this.enabled = state;
        localStorage.setItem('notificationsEnabled', state);
        if (state && this.permission !== 'granted') {
            this.requestPermission();
        }
    }

    toggleAdhan(state) {
        this.adhanEnabled = state;
        localStorage.setItem('adhanEnabled', state);
    }

    scheduleReminder(prayerName, timeString) {
        if (!this.enabled || this.permission !== 'granted') return;

        // timeString is 'HH:MM' (24h)
        const [hours, minutes] = timeString.split(':').map(Number);
        const now = new Date();
        const prayerTime = new Date();
        prayerTime.setHours(hours, minutes, 0, 0);

        if (prayerTime < now) return; // Time passed

        const timeUntil = prayerTime - now;

        // We set a timeout (in a real robust app valid service workers would handle this better for background)
        // For this demo, we use setTimeout if the tab is open.
        setTimeout(() => {
            this.showNotification(prayerName);
        }, timeUntil);
    }

    showNotification(prayerName) {
        const options = {
            body: `It is time for ${prayerName} prayer.`,
            icon: 'assets/icons/prayer-icon.png', // Placeholder
            vibrate: [200, 100, 200]
        };

        new Notification('Prayer Time', options);

        if (this.adhanEnabled) {
            this.playAdhan();
        }
    }

    playAdhan() {
        this.audio.play().catch(e => console.log("Audio play failed (interaction needed first):", e));
    }
}
