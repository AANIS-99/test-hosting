export class QiblaCompass {
    constructor() {
        this.compass = document.getElementById('qibla-compass');
        this.arrow = this.compass.querySelector('.arrow');
        this.status = document.getElementById('qibla-status');
        this.kaabaCoords = { lat: 21.4225, lng: 39.8262 };
    }

    start(userCoords) {
        if (!userCoords || userCoords.type !== 'coords') {
            this.status.textContent = "Location needed for Qibla";
            return;
        }

        if (window.DeviceOrientationEvent && typeof window.DeviceOrientationEvent.requestPermission === 'function') {
            // iOS 13+ requires permission
            this.status.textContent = "Tap compass to enable";
            this.compass.addEventListener('click', () => {
                DeviceOrientationEvent.requestPermission()
                    .then(response => {
                        if (response === 'granted') {
                            this.initListener(userCoords);
                        } else {
                            this.status.textContent = "Permission denied";
                        }
                    })
                    .catch(console.error);
            });
        } else {
            // Non-iOS or older devices
            this.initListener(userCoords);
        }
    }

    initListener(userCoords) {
        window.addEventListener('deviceorientation', (e) => {
            if (e.alpha !== null) {
                this.handleOrientation(e, userCoords);
            }
        });
        this.status.textContent = "Align device flat";
    }

    handleOrientation(event, userCoords) {
        const alpha = event.alpha; // Compass direction (0 = North)
        const qiblaAngle = this.calculateQibla(userCoords.latitude, userCoords.longitude);

        // Calculate rotation: We want the arrow to point to Qibla.
        // If phone points North (0), arrow should rotate Qibla degrees.
        // If phone rotates X degrees, arrow should rotate -X to stay pointing to Qibla.
        // Actually: Arrow rotation = Qibla Angle - Phone Heading
        // But alpha is 0 at North, increasing clockwise.
        // Webkit Compass Heading is better on iOS if available.

        let heading = alpha;
        if (event.webkitCompassHeading) {
            heading = event.webkitCompassHeading;
        }

        const rotation = qiblaAngle - heading;

        this.arrow.style.transform = `translate(-50%, -100%) rotate(${rotation}deg)`;
    }

    calculateQibla(lat, lng) {
        const phiK = this.kaabaCoords.lat * Math.PI / 180.0;
        const lambdaK = this.kaabaCoords.lng * Math.PI / 180.0;
        const phi = lat * Math.PI / 180.0;
        const lambda = lng * Math.PI / 180.0;
        const psi = 180.0 / Math.PI * Math.atan2(Math.sin(lambdaK - lambda), Math.cos(phi) * Math.tan(phiK) - Math.sin(phi) * Math.cos(lambdaK - lambda));
        return Math.round(psi);
    }
}
