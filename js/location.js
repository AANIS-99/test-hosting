export class LocationManager {
    constructor() {
        this.coords = null;
        this.city = null;
        this.country = null;
        this.manualMode = false;
        
        // Load saved manually set location if exists
        const savedLocation = localStorage.getItem('userLocation');
        if (savedLocation) {
            const loc = JSON.parse(savedLocation);
            if (loc.manual) {
                this.city = loc.city;
                this.country = loc.country;
                this.manualMode = true;
            }
        }
    }

    async getLocation() {
        if (this.manualMode && this.city && this.country) {
            return { type: 'city', city: this.city, country: this.country };
        }

        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject(new Error('Geolocation not supported'));
                return;
            }

            navigator.geolocation.getCurrentPosition(
                (position) => {
                    this.coords = {
                        latitude: position.coords.latitude,
                        longitude: position.coords.longitude
                    };
                    resolve({ type: 'coords', ...this.coords });
                },
                (error) => {
                    console.warn('Geolocation error:', error);
                    // If error, check if we have fallback city
                    if (this.city) {
                         resolve({ type: 'city', city: this.city, country: this.country });
                    } else {
                        reject(error);
                    }
                }
            );
        });
    }

    setManualLocation(city, country) {
        this.city = city;
        this.country = country;
        this.manualMode = true;
        this.coords = null;
        localStorage.setItem('userLocation', JSON.stringify({
            manual: true,
            city: city,
            country: country
        }));
    }

    resetToAuto() {
        this.manualMode = false;
        localStorage.removeItem('userLocation');
    }
}
