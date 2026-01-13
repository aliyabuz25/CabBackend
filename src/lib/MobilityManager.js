const { randomUUID } = require('crypto');

class MobilityManager {
    constructor(userStorage, rideStorage, io) {
        this.userStorage = userStorage;
        this.rideStorage = rideStorage;
        this.io = io;
        this.liveLocations = new Map(); // userId -> { lat, lng, role, lastSeen }
        this.activeRides = new Map();   // rideId -> rideData
    }

    updateLocation(userId, data) {
        const location = {
            ...data,
            lastSeen: new Date().toISOString()
        };
        this.liveLocations.set(userId, location);
        this.io.emit('location-broadcast', { userId, ...location });
    }

    async requestRide(passengerId, details) {
        const rideId = randomUUID();
        const ride = {
            id: rideId,
            passengerId,
            ...details,
            status: 'pending',
            estimatedPrice: 75.00, // Fixed corporate rate for demo, should be distance based later
            createdAt: new Date().toISOString()
        };

        this.activeRides.set(rideId, ride);

        // Alert available drivers
        const users = await this.userStorage.read();
        const approvedDrivers = users.filter(u => u.role === 'driver' && u.approved);

        approvedDrivers.forEach(driver => {
            this.io.to(driver.id).emit('new-ride-request', ride);
        });

        return ride;
    }

    async acceptRide(rideId, driverId) {
        const ride = this.activeRides.get(rideId);
        if (!ride || ride.status !== 'pending') return null;

        const users = await this.userStorage.read();
        const driver = users.find(u => u.id === driverId);
        if (!driver) return null;

        ride.status = 'accepted';
        ride.driverId = driverId;
        ride.driverInfo = {
            firstName: driver.firstName,
            lastName: driver.lastName,
            plate: driver.plate,
            gsm: driver.gsm,
            rating: "5.0" // Real ratings from DB would go here
        };


        // Persistence
        await this.rideStorage.push(ride);

        // Notifications
        this.io.to(ride.passengerId).emit('ride-accepted', ride);
        this.io.emit('ride-status-update', ride);

        return ride;
    }

    async completeRide(rideId) {
        const ride = this.activeRides.get(rideId);
        if (!ride) return null;

        ride.status = 'completed';
        ride.completedAt = new Date().toISOString();

        // Update persistence
        const rides = await this.rideStorage.read();
        const idx = rides.findIndex(r => r.id === rideId);
        if (idx !== -1) {
            rides[idx] = ride;
            await this.rideStorage.write(rides);
        }

        this.activeRides.delete(rideId);
        this.io.emit('ride-status-update', ride);
        return ride;
    }

    async getAnalytics() {
        const rides = await this.rideStorage.read();
        const users = await this.userStorage.read();

        const totalRevenue = rides
            .filter(r => r.status === 'completed')
            .reduce((sum, r) => sum + parseFloat(r.estimatedPrice || 0), 0);

        const completedRides = rides.filter(r => r.status === 'completed').length;

        // Simple hourly distribution
        const hourlyData = new Array(24).fill(0);
        rides.forEach(r => {
            const hour = new Date(r.createdAt).getHours();
            hourlyData[hour]++;
        });

        return {
            stats: {
                totalUsers: users.length,
                totalDrivers: users.filter(u => u.role === 'driver').length,
                totalRevenue: totalRevenue.toFixed(2),
                completedRides,
                activeDrivers: this.liveLocations.size
            },
            hourlyData
        };
    }

    getLiveState() {
        return {
            liveLocations: Object.fromEntries(this.liveLocations),
            activeRides: Object.fromEntries(this.activeRides)
        };
    }
}

module.exports = MobilityManager;
