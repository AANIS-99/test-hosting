export class PrayerTimesService {
    constructor() {
        // Default: ISNA (2)
        this.method = localStorage.getItem('calcMethod') || 2;
    }

    setMethod(methodId) {
        this.method = methodId;
        localStorage.setItem('calcMethod', methodId);
    }

    async getPrayerTimes(locationData) {
        const date = new Date();
        const month = date.getMonth() + 1;
        const year = date.getFullYear();

        let url = '';
        if (locationData.type === 'coords') {
            url = `https://api.aladhan.com/v1/calendar/${year}/${month}?latitude=${locationData.latitude}&longitude=${locationData.longitude}&method=${this.method}`;
        } else if (locationData.type === 'city') {
            url = `https://api.aladhan.com/v1/calendarByCity/${year}/${month}?city=${locationData.city}&country=${locationData.country}&method=${this.method}`;
        }

        try {
            const response = await fetch(url);
            const data = await response.json();

            if (data.code === 200) {
                // API returns array of days for the month.
                // storing the whole month data to easily switch views
                return data.data;
            } else {
                throw new Error('API Error');
            }
        } catch (error) {
            console.error('Failed to fetch prayer times:', error);
            return null;
        }
    }

    getTodayPrayers(monthData) {
        if (!monthData) return null;
        const todayDate = new Date().getDate(); // 1-31
        // API data array index matches date-1 usually, but safer to match DD-MM-YYYY if needed. 
        // Aladhan calendar array is 0-indexed for days. Day 1 is index 0.
        return monthData[todayDate - 1].timings;
    }

    getTodayDate(monthData) {
        if (!monthData) return null;
        const todayDate = new Date().getDate();
        return monthData[todayDate - 1].date;
    }

    getWeekPrayers(monthData) {
        if (!monthData) return [];
        const today = new Date();
        const startDay = today.getDate();
        const endDay = Math.min(startDay + 6, monthData.length); // Next 7 days or end of month

        // Slice the array for the next week (or remaining days of month)
        // Aladhan days are 0-indexed in the array (Day 1 = index 0)
        return monthData.slice(startDay - 1, endDay);
    }

    getNextPrayer(timings) {
        const now = new Date();
        const validPrayers = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

        // Convert times to Date objects for today
        // Note: API returns times like "05:00 (EST)" sometimes in calendar, but usually "05:00" in straight timings. 
        // Calendar API "timings" values are "HH:MM (TZ)". We need to split properly.

        let bestNext = null;

        for (let name of validPrayers) {
            let timeStr = timings[name];
            // Handle "05:00 (EST)" format if present
            timeStr = timeStr.split(' ')[0];

            const [hours, mins] = timeStr.split(':').map(Number);
            const pDate = new Date();
            pDate.setHours(hours, mins, 0, 0);

            if (pDate > now) {
                return { name, time: pDate, timeStr };
            }
        }

        // If no more prayers today, next is Fajr tomorrow
        // For simplicity/robustness without passing full month array here, 
        // we assume tomorrow's Fajr is similar time to today's. 
        // (A small error of minutes is acceptable for the "Next Prayer" label until midnight crossover updates the day)
        let fajrStr = timings['Fajr'];
        fajrStr = fajrStr.split(' ')[0];
        const [fHours, fMins] = fajrStr.split(':').map(Number);
        const tomorrowFajr = new Date();
        tomorrowFajr.setDate(tomorrowFajr.getDate() + 1);
        tomorrowFajr.setHours(fHours, fMins, 0, 0);

        return { name: 'Fajr', time: tomorrowFajr, timeStr: fajrStr, isTomorrow: true };
    }
}
