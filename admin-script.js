console.log('📌 Admin Script loaded');

// ========== ADMIN PASSWORD CONFIGURATION ==========
// 🔐 غيّر هذا الرقم السري لكلمة مرور أقوى
const ADMIN_PASSWORD = 'admin123'; // ⚠️ غيّر هذا الباسورد

// ========== LOGIN FUNCTION ==========
function handleLogin(event) {
    event.preventDefault();
    
    const passwordInput = document.getElementById('adminPassword');
    const errorMessage = document.getElementById('errorMessage');
    const enteredPassword = passwordInput.value;
    
    if (enteredPassword === ADMIN_PASSWORD) {
        // ✅ كلمة المرور صحيحة
        sessionStorage.setItem('adminLoggedIn', 'true');
        document.getElementById('loginScreen').classList.add('hidden');
        loadOrders();
    } else {
        // ❌ كلمة المرور خاطئة
        errorMessage.textContent = '❌ كلمة المرور خاطئة! / Falsches Passwort!';
        errorMessage.classList.add('show');
        passwordInput.value = '';
        
        setTimeout(() => {
            errorMessage.classList.remove('show');
        }, 3000);
    }
}

// ========== LOGOUT FUNCTION ==========
function handleLogout() {
    sessionStorage.removeItem('adminLoggedIn');
    document.getElementById('loginScreen').classList.remove('hidden');
    document.getElementById('adminPassword').value = '';
    document.getElementById('ordersContainer').innerHTML = '<div class="loading"><i class="fas fa-spinner"></i> جاري التحميل / Wird geladen...</div>';
}

// ========== CHECK LOGIN ON PAGE LOAD ==========
window.addEventListener('DOMContentLoaded', () => {
    if (sessionStorage.getItem('adminLoggedIn') !== 'true') {
        document.getElementById('loginScreen').classList.remove('hidden');
    } else {
        document.getElementById('loginScreen').classList.add('hidden');
    }
    
    // Setup logout button
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }
    
    // Focus on password input when login screen is shown
    const passwordInput = document.getElementById('adminPassword');
    if (passwordInput && document.getElementById('loginScreen').classList.contains('login-screen')) {
        passwordInput.focus();
    }
});

// ========== FIREBASE CONFIGURATION ==========
const firebaseConfig = {
  apiKey: "AIzaSyAJI1xWGkO-AwYY8mtWZgFuqzw6J_zXPEE",
  authDomain: "milano-4a598.firebaseapp.com",
  projectId: "milano-4a598",
  storageBucket: "milano-4a598.firebasestorage.app",
  messagingSenderId: "994151481133",
  appId: "1:994151481133:web:1d6c7275b5b17704c2dda4",
  measurementId: "G-45YBDH4H8N"
};

// Initialize Firebase
let db = null;
try {
    firebase.initializeApp(firebaseConfig);
    db = firebase.firestore();
    console.log('✅ Firebase initialized successfully');
} catch (error) {
    console.error('❌ Firebase initialization error:', error);
}

// ========== FIRESTORE FUNCTIONS ==========
async function getOrdersFromFirestore() {
    try {
        if (!db) throw new Error('Firestore not initialized');
        
        const snapshot = await db.collection('orders').orderBy('timestamp', 'desc').get();
        const orders = [];
        
        snapshot.forEach(doc => {
            orders.push({
                id: doc.id,
                ...doc.data()
            });
        });
        
        console.log('✅ Orders loaded:', orders.length);
        return orders;
    } catch (error) {
        console.error('❌ Error loading orders:', error);
        return [];
    }
}

async function deleteOrderFromFirestore(orderId) {
    try {
        if (!db) throw new Error('Firestore not initialized');
        
        await db.collection('orders').doc(orderId).delete();
        console.log('✅ Order deleted:', orderId);
        return true;
    } catch (error) {
        console.error('❌ Error deleting order:', error);
        return false;
    }
}

async function updateOrderStatus(orderId, newStatus) {
    try {
        if (!db) throw new Error('Firestore not initialized');
        
        await db.collection('orders').doc(orderId).update({
            status: newStatus
        });
        console.log('✅ Order status updated:', orderId, newStatus);
        return true;
    } catch (error) {
        console.error('❌ Error updating order status:', error);
        return false;
    }
}

// ========== UI FUNCTIONS ==========
function formatDate(timestamp) {
    if (!timestamp) return 'N/A';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleString('de-DE', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
}

function formatPrice(price) {
    return parseFloat(price).toFixed(2) + '€';
}

function generateOrderHTML(order) {
    const items = order.items || [];
    const totalPrice = parseFloat(order.totalPrice) || 0;
    const finalPrice = parseFloat(order.finalPrice) || 0;
    const status = order.status || 'new';
    const customerName = order.customerName || 'بدون اسم / Kein Name';
    const remarks = order.remarks || 'بدون ملاحظات / Keine Bemerkungen';
    const statusLabels = {
        'new': 'جديد / Neu',
        'processing': 'قيد الإعداد / In Bearbeitung',
        'ready': 'جاهز / Bereit',
        'completed': 'مكتمل / Erledigt'
    };

    let itemsHTML = items.map(item => `
        <div class="order-item">
            <span class="item-name">${item.name || 'Unknown'}</span>
            <span class="item-price">${formatPrice(item.price || 0)}</span>
        </div>
    `).join('');

    return `
        <div class="order-card">
            <div class="order-header">
                <div>
                    <div class="order-id">طلب #${order.id.substring(0, 8)}</div>
                    <div class="order-time">${formatDate(order.timestamp)}</div>
                    <div class="customer-info">
                        <div><i class="fas fa-user"></i> ${customerName}</div>
                        <div><i class="fas fa-note-sticky"></i> ملاحظات / Bemerkung: <strong>${remarks}</strong></div>
                    </div>
                </div>
                <span class="order-status ${status}">${statusLabels[status] || status}</span>
            </div>

            <div class="order-details">
                <div class="order-items">
                    ${itemsHTML || '<div class="order-item"><span>لا توجد عناصر / Keine Artikel</span></div>'}
                </div>

                <div class="order-summary">
                    <div class="summary-item">
                        <div class="summary-label">السعر الإجمالي / Gesamtpreis</div>
                        <div class="summary-value">${formatPrice(totalPrice)}</div>
                    </div>
                    <div class="summary-item">
                        <div class="summary-label">السعر النهائي / Endpreis</div>
                        <div class="summary-value">${formatPrice(finalPrice)}</div>
                    </div>
                </div>
            </div>

            <div class="order-actions">
                <button class="action-btn" onclick="changeStatus('${order.id}', 'processing')">
                    <i class="fas fa-spinner"></i> قيد الإعداد / Bearbeitung
                </button>
                <button class="action-btn" onclick="changeStatus('${order.id}', 'ready')">
                    <i class="fas fa-check"></i> جاهز / Bereit
                </button>
                <button class="action-btn" onclick="changeStatus('${order.id}', 'completed')">
                    <i class="fas fa-check-circle"></i> مكتمل / Erledigt
                </button>
                <button class="action-btn" onclick="printInvoice('${order.id}')">
                    <i class="fas fa-print"></i> طباعة / Drucken
                </button>
                <button class="action-btn delete" onclick="deleteOrder('${order.id}')">
                    <i class="fas fa-trash"></i> حذف / Löschen
                </button>
            </div>
        </div>
    `;
}

async function loadOrders() {
    const container = document.getElementById('ordersContainer');
    container.innerHTML = '<div class="loading"><i class="fas fa-spinner"></i> جاري التحميل / Wird geladen...</div>';

    const orders = await getOrdersFromFirestore();
    
    // Cache orders for print functionality
    ordersCache = {};
    orders.forEach(order => {
        ordersCache[order.id] = order;
    });

    if (orders.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-inbox"></i>
                <p>لا توجد طلبات حتى الآن / Bisher keine Bestellungen</p>
            </div>
        `;
        updateStats(orders);
        return;
    }

    container.innerHTML = orders.map(order => generateOrderHTML(order)).join('');
    updateStats(orders);
}

function updateStats(orders) {
    const totalOrders = orders.length;
    const newOrders = orders.filter(o => o.status === 'new').length;
    const totalSales = orders.reduce((sum, order) => sum + (parseFloat(order.finalPrice) || 0), 0);

    document.getElementById('totalOrders').textContent = totalOrders;
    document.getElementById('newOrders').textContent = newOrders;
    document.getElementById('totalSales').textContent = formatPrice(totalSales);
}

async function deleteOrder(orderId) {
    if (!confirm('هل أنت متأكد من حذف هذا الطلب؟ / Möchten Sie diese Bestellung wirklich löschen?')) {
        return;
    }

    const success = await deleteOrderFromFirestore(orderId);
    if (success) {
        loadOrders();
    } else {
        alert('خطأ في حذف الطلب / Fehler beim Löschen der Bestellung');
    }
}

async function changeStatus(orderId, newStatus) {
    const success = await updateOrderStatus(orderId, newStatus);
    if (success) {
        loadOrders();
    } else {
        alert('خطأ في تحديث حالة الطلب / Fehler beim Aktualisieren des Bestellungsstatus');
    }
}

async function clearAllOrders() {
    if (!confirm('⚠️ هل أنت متأكد من مسح جميع الطلبات؟ / Möchten Sie wirklich alle Bestellungen löschen?\n\nلا يمكن التراجع عن هذا! / Dies kann nicht rückgängig gemacht werden!')) {
        return;
    }

    const orders = await getOrdersFromFirestore();
    let deleted = 0;

    for (const order of orders) {
        const success = await deleteOrderFromFirestore(order.id);
        if (success) deleted++;
    }

    alert(`تم حذف ${deleted} طلب / ${deleted} Bestellungen gelöscht`);
    loadOrders();
}

let realtimeListener = null;
let previousOrderCount = 0;
let ordersCache = {};

function setupRealtimeListener() {
    if (!db) return;
    
    if (realtimeListener) {
        console.log('ℹ️ Real-time listener already active');
        return;
    }

    realtimeListener = db.collection('orders').orderBy('timestamp', 'desc').onSnapshot((snapshot) => {
        const orders = [];
        const currentOrderCount = snapshot.docs.length;
        
        snapshot.forEach(doc => {
            orders.push({
                id: doc.id,
                ...doc.data()
            });
        });
        
        console.log(`📊 Orders: ${currentOrderCount} (Previous: ${previousOrderCount})`);
        
        const container = document.getElementById('ordersContainer');
        if (orders.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-inbox"></i>
                    <p>لا توجد طلبات حتى الآن / Bisher keine Bestellungen</p>
                </div>
            `;
        } else {
            container.innerHTML = orders.map(order => generateOrderHTML(order)).join('');
            
            orders.forEach(order => {
                ordersCache[order.id] = order;
            });
        }
        
        updateStats(orders);
        
        if (previousOrderCount > 0 && currentOrderCount > previousOrderCount) {
            console.log('🔔 🔔 🔔 NEW ORDER DETECTED! 🔔 🔔 🔔');
            playOrderNotificationSound();
        }
        
        previousOrderCount = currentOrderCount;
        console.log('✅ Listener ready for new orders');
    }, (error) => {
        console.error('❌ Real-time listener error:', error);
    });
}

// ========== PRINT INVOICE FUNCTION ==========
function printInvoice(orderId) {
    const order = ordersCache[orderId];
    if (!order) {
        alert('خطأ في تحميل بيانات الطلب / Fehler beim Laden der Bestelldaten');
        return;
    }

    const items = order.items || [];
    const totalPrice = parseFloat(order.totalPrice) || 0;
    const deliveryCost = parseFloat(order.deliveryCost) || 0;
    const finalPrice = parseFloat(order.finalPrice) || 0;
    const customerName = order.customerName || 'بدون اسم / Kein Name';
    const remarks = order.remarks || 'بدون ملاحظات / Keine Bemerkungen';
    const timestamp = order.timestamp;
    const date = timestamp && timestamp.toDate ? timestamp.toDate() : new Date(timestamp);

    // Create print window
    const printWindow = window.open('', '', 'height=600,width=800');
    
    let itemsHTML = items.map((item, index) => `
        <tr>
            <td style="text-align: center; padding: 8px;">${index + 1}</td>
            <td style="padding: 8px;">${item.name || 'Unknown'}</td>
            <td style="text-align: center; padding: 8px;">${item.size ? item.size : '-'}</td>
            <td style="text-align: center; padding: 8px;">${item.quantity || 1}</td>
            <td style="text-align: right; padding: 8px;">€${(item.price || 0).toFixed(2)}</td>
            <td style="text-align: right; padding: 8px;">€${((item.price * (item.quantity || 1)).toFixed(2))}</td>
        </tr>
    `).join('');

    const printHTML = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>Rechnung #${orderId.substring(0, 8)}</title>
            <style>
                * {
                    margin: 0;
                    padding: 0;
                    box-sizing: border-box;
                }
                body {
                    font-family: 'Arial', sans-serif;
                    padding: 20px;
                    background: white;
                }
                .invoice-container {
                    max-width: 800px;
                    margin: 0 auto;
                    background: white;
                    padding: 30px;
                    border: 2px solid #ff6b35;
                    border-radius: 8px;
                }
                .invoice-header {
                    text-align: center;
                    margin-bottom: 30px;
                    border-bottom: 3px solid #ff6b35;
                    padding-bottom: 15px;
                }
                .invoice-header h1 {
                    color: #ff6b35;
                    font-size: 36px;
                    margin-bottom: 10px;
                }
                .invoice-header p {
                    color: #666;
                    font-size: 14px;
                }
                .invoice-number {
                    color: #999;
                    font-size: 12px;
                    margin-top: 5px;
                }
                .customer-section {
                    display: flex;
                    justify-content: space-between;
                    margin-bottom: 20px;
                    gap: 30px;
                }
                .customer-info {
                    flex: 1;
                }
                .customer-info h3 {
                    color: #333;
                    font-size: 14px;
                    margin-bottom: 8px;
                }
                .customer-info p {
                    color: #666;
                    font-size: 13px;
                    margin: 4px 0;
                }
                .order-date {
                    flex: 1;
                    text-align: right;
                }
                .order-date h3 {
                    color: #333;
                    font-size: 14px;
                    margin-bottom: 8px;
                }
                .order-date p {
                    color: #666;
                    font-size: 13px;
                    margin: 4px 0;
                }
                table {
                    width: 100%;
                    border-collapse: collapse;
                    margin: 20px 0;
                }
                thead {
                    background: #f5f5f5;
                    border-bottom: 2px solid #ff6b35;
                }
                th {
                    padding: 12px;
                    text-align: left;
                    color: #333;
                    font-weight: bold;
                    font-size: 13px;
                }
                td {
                    border-bottom: 1px solid #eee;
                }
                .summary-section {
                    margin-top: 20px;
                    padding-top: 20px;
                    border-top: 2px solid #ff6b35;
                    text-align: right;
                }
                .summary-row {
                    display: flex;
                    justify-content: flex-end;
                    padding: 8px 0;
                    font-size: 14px;
                }
                .summary-label {
                    flex: 1;
                    text-align: right;
                    padding-right: 20px;
                    color: #666;
                }
                .summary-value {
                    width: 100px;
                    text-align: right;
                    color: #333;
                    font-weight: bold;
                }
                .total-row {
                    display: flex;
                    justify-content: flex-end;
                    padding: 12px 0;
                    font-size: 18px;
                    margin-top: 10px;
                    padding-top: 10px;
                    border-top: 2px solid #ff6b35;
                }
                .total-label {
                    flex: 1;
                    text-align: right;
                    padding-right: 20px;
                    color: #ff6b35;
                    font-weight: bold;
                }
                .total-value {
                    width: 100px;
                    text-align: right;
                    color: #ff6b35;
                    font-weight: bold;
                }
                .footer {
                    text-align: center;
                    margin-top: 30px;
                    padding-top: 20px;
                    border-top: 1px solid #ddd;
                    color: #999;
                    font-size: 12px;
                }
                @media print {
                    body {
                        margin: 0;
                        padding: 0;
                    }
                    .invoice-container {
                        border: none;
                        box-shadow: none;
                    }
                }
            </style>
        </head>
        <body>
            <div class="invoice-container">
                <div class="invoice-header">
                    <h1>🍕 Milano Pizza</h1>
                    <p>RECHNUNG / الفاتورة</p>
                    <div class="invoice-number">Bestellnummer / رقم الطلب: #${orderId.substring(0, 8)}</div>
                </div>

                <div class="customer-section">
                    <div class="customer-info">
                        <h3>Kundeninfo / معلومات العميل</h3>
                        <p><strong>Name / الاسم:</strong> ${customerName}</p>
                        <p><strong>Bemerkung / ملاحظات:</strong> ${remarks}</p>
                    </div>
                    <div class="order-date">
                        <h3>Bestelldetails / تفاصيل الطلب</h3>
                        <p><strong>Datum / التاريخ:</strong> ${date.toLocaleDateString('de-DE')}</p>
                        <p><strong>Uhrzeit / الوقت:</strong> ${date.toLocaleTimeString('de-DE')}</p>
                    </div>
                </div>

                <table>
                    <thead>
                        <tr>
                            <th>Nr.</th>
                            <th>Artikel / الصنف</th>
                            <th>Größe / الحجم</th>
                            <th>Menge / الكمية</th>
                            <th>Preis / السعر</th>
                            <th>Gesamt / الإجمالي</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${itemsHTML}
                    </tbody>
                </table>

                <div class="summary-section">
                    <div class="summary-row">
                        <div class="summary-label">Summe / الإجمالي:</div>
                        <div class="summary-value">€${totalPrice.toFixed(2)}</div>
                    </div>
                    ${deliveryCost > 0 ? `
                    <div class="summary-row">
                        <div class="summary-label">Liefergebühr / رسوم التوصيل:</div>
                        <div class="summary-value">€${deliveryCost.toFixed(2)}</div>
                    </div>
                    ` : ''}
                    <div class="total-row">
                        <div class="total-label">GESAMTBETRAG / المبلغ الإجمالي:</div>
                        <div class="total-value">€${finalPrice.toFixed(2)}</div>
                    </div>
                </div>

                <div class="footer">
                    <p>Vielen Dank für Ihren Einkauf! / شكراً لك على تسوقك!</p>
                    <p>Milano Pizza - ${date.getFullYear()}</p>
                </div>
            </div>

            <script>
                window.addEventListener('load', function() {
                    window.print();
                });
            </script>
        </body>
        </html>
    `;

    printWindow.document.write(printHTML);
    printWindow.document.close();
}

// ========== ORDER NOTIFICATION SOUND SYSTEM ==========
let audioContextEnabled = false;

function playOrderNotificationSound() {
    try {
        console.log('🔔 PLAYING SOUND: New order notification!');
        
        const audio = new Audio('hi.mp3');
        audio.volume = 1;
        
        const playPromise = audio.play();
        if (playPromise !== undefined) {
            playPromise.then(() => {
                console.log('✅ Sound played successfully!');
            }).catch(error => {
                console.error('❌ Sound error:', error.name, error.message);
                
                if (error.name === 'NotAllowedError') {
                    console.warn('⚠️ Autoplay blocked - showing alert');
                    alert('🔔 طلب جديد وصل! / New order arrived!');
                    document.title = '🔔 NEW ORDER!';
                    setTimeout(() => {
                        document.title = 'Admin Panel - Milano Pizza';
                    }, 5000);
                }
            });
        }
    } catch (error) {
        console.error('❌ Error in playOrderNotificationSound:', error);
        alert('🔔 طلب جديد وصل! / New order arrived!');
    }
}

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

// ========== EVENT LISTENERS ==========
document.addEventListener('DOMContentLoaded', () => {
    console.log('🎯 Admin page DOMContentLoaded');
    console.log('🔔 Sound system ready');
    
    // Enable audio on any user interaction
    document.addEventListener('click', enableAudioPlayback, { once: true });
    document.addEventListener('keydown', enableAudioPlayback, { once: true });
    
    // Load initial orders and start real-time listener
    loadOrders();
    setupRealtimeListener();

    // Setup button listeners
    const refreshBtn = document.getElementById('refreshBtn');
    const clearAllBtn = document.getElementById('clearAllBtn');
    
    if (refreshBtn) {
        refreshBtn.addEventListener('click', loadOrders);
    }
    if (clearAllBtn) {
        clearAllBtn.addEventListener('click', clearAllOrders);
    }
    
    console.log('🎯 Admin page initialization complete');
});