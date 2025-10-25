// ========== ORDER NOTIFICATION SOUND SYSTEM ==========
let audioContextEnabled = false;

function enableAudioPlayback() {
    if (!audioContextEnabled) {
        try {
            const audio = new Audio('hi.mp3');
            audio.volume = 0;
            audio.play().then(() => {
                audio.pause();
                audioContextEnabled = true;
                console.log('✅ Audio context enabled');
            }).catch(() => {
                console.log('ℹ️ Audio context activation skipped');
            });
        } catch (error) {
            console.log('ℹ️ Audio initialization skipped');
        }
    }
}

// ========== SETUP ADMIN REALTIME LISTENER ==========
function setupAdminRealtimeListener() {
    if (!db) return;

    if (adminRealtimeListener) {
        console.log('ℹ️ Admin real-time listener already active');
        return;
    }

    // Enable audio context on first user interaction
    document.addEventListener('keydown', enableAudioPlayback, { once: true });

    adminRealtimeListener = db.collection('orders').orderBy('timestamp', 'desc').onSnapshot((snapshot) => {
        const orders = [];
        const currentOrderCount = snapshot.docs.length;

        snapshot.forEach(doc => {
            orders.push({
                id: doc.id,
                ...doc.data()
            });
        });

        console.log(`📊 Admin Orders: ${currentOrderCount} (Previous: ${previousOrderCount})`);

        if (previousOrderCount > 0 && currentOrderCount > previousOrderCount) {
            console.log('🔔 🔔 🔔 NEW ORDER DETECTED! 🔔 🔔 🔔');
            playOrderNotificationSound();
        }

        previousOrderCount = currentOrderCount;
        displayAdminOrders(orders);
        updateAdminStats(orders);

        console.log('✅ Admin listener ready for new orders');
    }, (error) => {
        console.error('❌ Admin real-time listener error:', error);
    });
}
