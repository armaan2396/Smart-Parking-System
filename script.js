// ================= GLOBAL DATA =================
const totalSlots = 30;
const pricing = { Car: 25, Bike: 15, EV: 20, Truck: 40, Bus: 50 };

let revenue = 0;
let revenueHistory = [];

// Floor-based parking slots
let floors = [
    { 
        id: 1, 
        type: "Parking", 
        revenue: 0, 
        occupied: 0, 
        total: 6, 
        slots: Array(6).fill(null),
        vehicleStats: { Car: 0, Bike: 0, EV: 0, Truck: 0, Bus: 0 }
    },
    { 
        id: 2, 
        type: "Parking", 
        revenue: 0, 
        occupied: 0, 
        total: 6, 
        slots: Array(6).fill(null),
        vehicleStats: { Car: 0, Bike: 0, EV: 0, Truck: 0, Bus: 0 }
    },
    { 
        id: 3, 
        type: "Parking", 
        revenue: 0, 
        occupied: 0, 
        total: 6, 
        slots: Array(6).fill(null),
        vehicleStats: { Car: 0, Bike: 0, EV: 0, Truck: 0, Bus: 0 }
    },
    { 
        id: 4, 
        type: "Service", 
        revenue: 0, 
        occupied: 0, 
        total: 6, 
        slots: Array(6).fill(null),
        vehicleStats: { Car: 0, Bike: 0, EV: 0, Truck: 0, Bus: 0 }
    },
    { 
        id: 5, 
        type: "Service", 
        revenue: 0, 
        occupied: 0, 
        total: 6, 
        slots: Array(6).fill(null),
        vehicleStats: { Car: 0, Bike: 0, EV: 0, Truck: 0, Bus: 0 }
    }
];

let parkingSlots = [];
// Combine all floor slots into a single array for backward compatibility
floors.forEach(floor => {
    parkingSlots = [...parkingSlots, ...floor.slots];
});

let vehicleStats = { Car: 0, Bike: 0, EV: 0, Truck: 0, Bus: 0 };

let washCart = [];
let washTotal = 0;
let washBookings = [];

let fuelRevenue = 0;
let fuelRevenueHistory = [];
let cngCount = 0;
let evCount = 0;
let fuelBookings = [];

// Chart instances
let revenueChart, vehicleChart, fuelChart, fuelRevenueChart, floorChart;

// ================= ADMIN AUTHENTICATION =================
let isAdminAuthenticated = false;
const ADMIN_PASSWORD = "Hitma45"; // Only you know this

// ================= INITIALIZATION =================
document.addEventListener('DOMContentLoaded', function() {
    initParking();
    updateClock();
    setInterval(updateClock, 1000);
    updateCharts();
    updateFuelCharts();
    renderWashHistory();
    renderFuelHistory();
    updateStats();
    setActiveMenuItem('dashboard');
    
    // Check if there's saved theme
    if (localStorage.getItem('theme') === 'dark') {
        document.body.classList.add('dark');
        if (document.getElementById("themeToggle")) {
            document.getElementById("themeToggle").checked = true;
        }
    }
});

// ================= SECTION SWITCH =================
function showSection(section) {
    document.querySelectorAll(".main > div").forEach(d => d.classList.add("hidden"));
    document.getElementById(section + "Section").classList.remove("hidden");
    setActiveMenuItem(section);
    
    setTimeout(() => {
        if (section === 'dashboard') {
            updateCharts();
        }
        if (section === 'filling') {
            updateFuelCharts();
        }
        if (section === 'floors') {
            updateFloorDisplay();
            showFloor(1);
        }
    }, 100);
}

function showAdminSection() {
    // Hide all other sections
    document.querySelectorAll(".main > div").forEach(d => d.classList.add("hidden"));
    document.getElementById("adminSection").classList.remove("hidden");
    setActiveMenuItem('administrator');
    
    if (isAdminAuthenticated) {
        document.getElementById("adminLoginForm").classList.add("hidden");
        document.getElementById("adminDashboard").classList.remove("hidden");
        refreshAdminData();
    } else {
        document.getElementById("adminLoginForm").classList.remove("hidden");
        document.getElementById("adminDashboard").classList.add("hidden");
    }
}

function setActiveMenuItem(section) {
    document.querySelectorAll('.menu li').forEach(li => {
        li.classList.remove('active');
        if (li.textContent.toLowerCase().includes(section)) {
            li.classList.add('active');
        }
    });
}

// ================= NOTIFICATION SYSTEM =================
function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    
    const icon = type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle';
    
    notification.innerHTML = `
        <i class="fas ${icon}"></i>
        <span>${message}</span>
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideInRight 0.3s reverse';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// ================= ADVANCED CLOCK =================
function updateClock() {
    const now = new Date();
    let hrs = now.getHours();
    let mins = now.getMinutes();
    let secs = now.getSeconds();
    const ampm = hrs >= 12 ? "PM" : "AM";
    hrs = hrs % 12;
    hrs = hrs ? hrs : 12;
    hrs = hrs < 10 ? "0" + hrs : hrs;
    mins = mins < 10 ? "0" + mins : mins;
    secs = secs < 10 ? "0" + secs : secs;

    if (document.getElementById("clock")) {
        document.getElementById("clock").innerHTML =
            `${hrs}:${mins}:${secs} <span style="font-size:14px">${ampm}</span>`;
    }

    if (document.getElementById("date")) {
        document.getElementById("date").innerText =
            now.toLocaleDateString("en-IN", { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    }

    let greeting = "";
    let hour = now.getHours();

    if (hour < 12) greeting = "Good Morning ☀️";
    else if (hour < 17) greeting = "Good Afternoon 🌤";
    else if (hour < 21) greeting = "Good Evening 🌙";
    else greeting = "Working Late 🚀";

    if (document.getElementById("greeting")) {
        document.getElementById("greeting").innerText = `${greeting}, Armaan`;
    }
}

// ================= THEME TOGGLE =================
const toggle = document.getElementById("themeToggle");
if (toggle) {
    toggle.addEventListener("change", function() {
        document.body.classList.toggle("dark");
        localStorage.setItem('theme', document.body.classList.contains('dark') ? 'dark' : 'light');
    });
}

// ================= PARKING FUNCTIONS WITH FLOOR INTEGRATION =================
function initParking() {
    let grid = document.getElementById("parkingGrid");
    if (!grid) return;

    grid.innerHTML = "";
    
    // Rebuild parkingSlots array from floors
    parkingSlots = [];
    floors.forEach(floor => {
        parkingSlots = [...parkingSlots, ...floor.slots];
    });

    parkingSlots.forEach((slot, i) => {
        let div = document.createElement("div");
        div.className = "slot " + (slot ? "occupied" : "available");
        
        // Find which floor this slot belongs to
        let floorNum = Math.floor(i / 6) + 1;
        let slotNum = (i % 6) + 1;
        
        div.innerText = `${floorNum}-${slotNum}`;

        if (slot) {
            div.setAttribute('data-vehicle', slot.vehicle);
            div.setAttribute('data-floor', floorNum);
        }

        div.onclick = () => {
            if (parkingSlots[i]) {
                if (confirm(`Release slot ${floorNum}-${slotNum} for vehicle ${parkingSlots[i].vehicle}?`)) {
                    // Update floor data
                    let floorIndex = floorNum - 1;
                    let floorSlotIndex = i % 6;
                    
                    let vehicleType = floors[floorIndex].slots[floorSlotIndex].type;
                    floors[floorIndex].vehicleStats[vehicleType]--;
                    floors[floorIndex].occupied--;
                    floors[floorIndex].revenue -= pricing[vehicleType];
                    floors[floorIndex].slots[floorSlotIndex] = null;
                    
                    // Update global stats
                    vehicleStats[vehicleType]--;
                    revenue -= pricing[vehicleType];
                    
                    // Rebuild parkingSlots
                    parkingSlots = [];
                    floors.forEach(floor => {
                        parkingSlots = [...parkingSlots, ...floor.slots];
                    });
                    
                    initParking();
                    updateStats();
                    updateCharts();
                    updateFloorDisplay();
                    showNotification(`Slot ${floorNum}-${slotNum} released`, 'success');
                }
            }
        };

        grid.appendChild(div);
    });

    updateStats();
}

function findAvailableFloorAndSlot() {
    for (let floorIndex = 0; floorIndex < floors.length; floorIndex++) {
        const floor = floors[floorIndex];
        if (floor.type === "Parking") {
            for (let slotIndex = 0; slotIndex < floor.slots.length; slotIndex++) {
                if (floor.slots[slotIndex] === null) {
                    return { floorIndex, slotIndex, floorNum: floorIndex + 1 };
                }
            }
        }
    }
    return null;
}

function bookParking() {
    let vehicle = document.getElementById("vehicleInput").value;
    let type = document.getElementById("vehicleType").value;

    if (!vehicle) {
        showNotification("Please enter vehicle number", 'error');
        return;
    }

    // Check if vehicle already parked anywhere
    let vehicleExists = false;
    floors.forEach(floor => {
        if (floor.slots.some(slot => slot && slot.vehicle === vehicle)) {
            vehicleExists = true;
        }
    });
    
    if (vehicleExists) {
        showNotification("Vehicle already parked", 'error');
        return;
    }

    // Find available floor and slot
    let available = findAvailableFloorAndSlot();
    
    if (!available) {
        showNotification("Parking Full 🚫", 'error');
        return;
    }

    let { floorIndex, slotIndex, floorNum } = available;
    
    // Book the slot
    floors[floorIndex].slots[slotIndex] = { vehicle, type };
    floors[floorIndex].vehicleStats[type]++;
    floors[floorIndex].occupied++;
    floors[floorIndex].revenue += pricing[type];
    
    // Update global stats
    vehicleStats[type]++;
    revenue += pricing[type];
    revenueHistory.push(pricing[type]);

    // Rebuild parkingSlots
    parkingSlots = [];
    floors.forEach(floor => {
        parkingSlots = [...parkingSlots, ...floor.slots];
    });

    initParking();
    updateStats();
    updateCharts();
    updateFloorDisplay();
    
    document.getElementById("vehicleInput").value = "";
    showNotification(`Vehicle ${vehicle} parked on Floor ${floorNum}, Slot ${slotIndex + 1}`, 'success');
}

// ================= UPDATE STATS =================
function updateStats() {
    const available = parkingSlots.filter(s => !s).length;
    const occupied = parkingSlots.filter(s => s).length;
    
    if (document.getElementById("availableSlots"))
        document.getElementById("availableSlots").innerText = available;

    if (document.getElementById("occupiedSlots"))
        document.getElementById("occupiedSlots").innerText = occupied;

    if (document.getElementById("revenue"))
        document.getElementById("revenue").innerText = "₹" + revenue;

    if (document.getElementById("fuelRevenue"))
        document.getElementById("fuelRevenue").innerText = "₹" + fuelRevenue;

    if (document.getElementById("cngCount"))
        document.getElementById("cngCount").innerText = cngCount;

    if (document.getElementById("evCount"))
        document.getElementById("evCount").innerText = evCount;
}

// ================= CHARTS =================
function updateCharts() {
    if (document.getElementById("revenueChart")) {
        if (revenueChart) revenueChart.destroy();
        revenueChart = new Chart(document.getElementById("revenueChart"), {
            type: "line",
            data: {
                labels: revenueHistory.map((_, i) => "T" + (i + 1)),
                datasets: [{
                    label: "Revenue (₹)",
                    data: revenueHistory,
                    borderColor: "#2563eb",
                    backgroundColor: "rgba(37,99,235,0.1)",
                    borderWidth: 3,
                    pointBackgroundColor: "#2563eb",
                    pointBorderColor: "#fff",
                    pointBorderWidth: 2,
                    pointRadius: 5,
                    pointHoverRadius: 8,
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: { color: 'rgba(0,0,0,0.05)' }
                    }
                }
            }
        });
    }

    if (document.getElementById("vehicleChart")) {
        if (vehicleChart) vehicleChart.destroy();
        vehicleChart = new Chart(document.getElementById("vehicleChart"), {
            type: "doughnut",
            data: {
                labels: Object.keys(vehicleStats),
                datasets: [{
                    data: Object.values(vehicleStats),
                    backgroundColor: ["#2563eb", "#22c55e", "#f59e0b", "#ef4444", "#8b5cf6"],
                    borderWidth: 0,
                    hoverOffset: 10
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'bottom' } },
                cutout: '70%'
            }
        });
    }
}

// ================= FLOOR MANAGEMENT FUNCTIONS =================
function updateFloorDisplay() {
    const floorCards = document.querySelectorAll('.floor-card');
    
    floors.forEach((floor, index) => {
        if (floorCards[index]) {
            const progressBar = floorCards[index].querySelector('.progress-bar div');
            const revenueSpan = floorCards[index].querySelector('.floor-revenue');
            const statsSpan = floorCards[index].querySelector('.floor-stats span:first-child');
            const occupiedSpan = floorCards[index].querySelector('.floor-occupied');
            
            let percentage = (floor.occupied / floor.total) * 100;
            if (progressBar) progressBar.style.width = percentage + '%';
            if (revenueSpan) revenueSpan.innerText = '₹' + floor.revenue;
            if (statsSpan) statsSpan.innerHTML = `<i class="fas fa-car"></i> ${floor.occupied}/${floor.total}`;
            if (occupiedSpan) occupiedSpan.innerText = floor.occupied;
        }
    });
}

function showFloor(id) {
    let floor = floors.find(f => f.id === id);
    if (!floor) return;

    document.getElementById("floorDetails").classList.remove("hidden");

    // Get vehicle distribution for this floor
    let vehicleBreakdown = Object.entries(floor.vehicleStats)
        .filter(([_, count]) => count > 0)
        .map(([type, count]) => `${type}: ${count}`)
        .join(', ');

    document.getElementById("floorInfo").innerHTML = `
        <div class="floor-info-grid">
            <p><strong><i class="fas fa-layer-group"></i> Floor:</strong> ${floor.id}</p>
            <p><strong><i class="fas fa-tag"></i> Type:</strong> ${floor.type}</p>
            <p><strong><i class="fas fa-chart-line"></i> Revenue:</strong> ₹${floor.revenue}</p>
            <p><strong><i class="fas fa-car"></i> Occupancy:</strong> ${floor.occupied}/${floor.total}</p>
            <p><strong><i class="fas fa-chart-pie"></i> Vehicles:</strong> ${vehicleBreakdown || 'None'}</p>
        </div>
    `;

    if (floorChart) floorChart.destroy();

    floorChart = new Chart(document.getElementById("floorRevenueChart"), {
        type: "bar",
        data: {
            labels: floors.map(f => "Floor " + f.id),
            datasets: [{
                label: "Revenue (₹)",
                data: floors.map(f => f.revenue),
                backgroundColor: ["#2563eb", "#3b82f6", "#60a5fa", "#8b5cf6", "#a78bfa"],
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { color: 'rgba(0,0,0,0.05)' }
                }
            }
        }
    });
}

// ================= CAR WASH FUNCTIONS =================
let pendingWashService = null;
let pendingWashPrice = null;

function addWashService(type, price) {
    pendingWashService = type;
    pendingWashPrice = price;
    openWashModal();
}

function openWashModal() {
    document.getElementById("washDetailsModal").classList.remove("hidden");
    document.getElementById("washVehicleNumber").value = "";
    document.getElementById("washVehicleType").value = "Car";
    document.getElementById("washNotes").value = "";
}

function closeWashModal() {
    document.getElementById("washDetailsModal").classList.add("hidden");
    pendingWashService = null;
    pendingWashPrice = null;
}

function processWashBooking() {
    const vehicleNumber = document.getElementById("washVehicleNumber").value;
    const vehicleType = document.getElementById("washVehicleType").value;
    const notes = document.getElementById("washNotes").value;

    if (!vehicleNumber) {
        showNotification("Please enter vehicle number", 'error');
        return;
    }

    // Check if vehicle exists in parking
    let vehicleFound = false;
    let vehicleFloor = null;
    let vehicleInfo = null;
    
    floors.forEach((floor, index) => {
        const slot = floor.slots.find(slot => slot && slot.vehicle === vehicleNumber);
        if (slot) {
            vehicleFound = true;
            vehicleFloor = index + 1;
            vehicleInfo = slot;
        }
    });

    if (!vehicleFound) {
        showNotification("Vehicle not found in parking. Please park first.", 'error');
        return;
    }

    washCart.push({
        type: pendingWashService,
        price: pendingWashPrice,
        vehicleNumber: vehicleNumber,
        vehicleType: vehicleInfo.type,
        notes: notes,
        floor: vehicleFloor,
        timestamp: new Date().toLocaleString()
    });

    washTotal += pendingWashPrice;
    renderWashCart();
    closeWashModal();
    showNotification(`${pendingWashService} added for vehicle ${vehicleNumber} (Floor ${vehicleFloor})`, 'success');
}

function renderWashCart() {
    let cart = document.getElementById("washCart");
    let cartCount = document.getElementById("cartCount");
    
    if (!cart) return;
    
    cart.innerHTML = "";
    if (cartCount) cartCount.innerText = washCart.length;
    
    washCart.forEach((item, index) => {
        cart.innerHTML += `
            <li class="cart-item">
                <div>
                    <strong>${item.type}</strong> - ₹${item.price}
                    <br>
                    <small>${item.vehicleNumber} (${item.vehicleType}) | Floor ${item.floor}</small>
                    ${item.notes ? `<br><small>📝 ${item.notes}</small>` : ''}
                </div>
                <button onclick="removeFromCart(${index})" class="remove-btn">
                    <i class="fas fa-times"></i>
                </button>
            </li>`;
    });
    
    document.getElementById("washTotal").innerText = washTotal;
}

function removeFromCart(index) {
    washTotal -= washCart[index].price;
    washCart.splice(index, 1);
    renderWashCart();
    showNotification('Item removed from cart', 'success');
}

function confirmWashBooking() {
    if (washCart.length === 0) {
        showNotification("Please select at least one service", 'error');
        return;
    }

    const bookingTotal = washCart.reduce((sum, item) => sum + item.price, 0);

    washBookings.push({
        services: [...washCart],
        total: bookingTotal,
        timestamp: new Date().toLocaleString()
    });

    // Add to revenue
    revenue += bookingTotal;
    revenueHistory.push(bookingTotal);

    // Clear cart
    washCart = [];
    washTotal = 0;

    renderWashCart();
    updateStats();
    updateCharts();
    renderWashHistory();

    showNotification(`Wash booking confirmed! Total: ₹${bookingTotal}`, 'success');
}

function renderWashHistory() {
    let history = document.getElementById("washHistory");
    if (!history) return;
    
    if (washBookings.length === 0) {
        history.innerHTML = `
            <h3><i class="fas fa-history"></i> Booking History</h3>
            <p style="text-align: center; color: var(--text-light); padding: 20px;">No bookings yet</p>
        `;
        return;
    }

    let html = '<h3><i class="fas fa-history"></i> Recent Wash Bookings</h3>';
    
    washBookings.slice().reverse().slice(0, 5).forEach((b, index) => {
        html += `
            <div class="cart-box" style="margin-top: 15px;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <p><strong>Booking #${washBookings.length - index}</strong></p>
                    <small>${b.timestamp}</small>
                </div>
                <p style="margin: 10px 0;"><strong>Total:</strong> ₹${b.total}</p>
                <small>Services: ${b.services.map(s => `${s.type} (${s.vehicleNumber} F${s.floor})`).join(', ')}</small>
            </div>`;
    });
    
    history.innerHTML = html;
}

// ================= FUEL FUNCTIONS WITH VEHICLE VERIFICATION =================
let pendingFuelType = null;
let pendingFuelPrice = null;

function addFuel(type, price) {
    pendingFuelType = type;
    pendingFuelPrice = price;
    openFuelModal();
}

function openFuelModal() {
    document.getElementById("fuelDetailsModal").classList.remove("hidden");
    document.getElementById("fuelVehicleNumber").value = "";
    document.getElementById("fuelVehicleType").value = "Car";
}

function closeFuelModal() {
    document.getElementById("fuelDetailsModal").classList.add("hidden");
    pendingFuelType = null;
    pendingFuelPrice = null;
}

function processFuelBooking() {
    const vehicleNumber = document.getElementById("fuelVehicleNumber").value;
    const vehicleType = document.getElementById("fuelVehicleType").value;

    if (!vehicleNumber) {
        showNotification("Please enter vehicle number", 'error');
        return;
    }

    // Check if vehicle exists in parking
    let vehicleFound = false;
    let vehicleFloor = null;
    let vehicleInfo = null;
    
    floors.forEach((floor, index) => {
        const slot = floor.slots.find(slot => slot && slot.vehicle === vehicleNumber);
        if (slot) {
            vehicleFound = true;
            vehicleFloor = index + 1;
            vehicleInfo = slot;
        }
    });

    if (!vehicleFound) {
        showNotification("Vehicle not found in parking. Please park first.", 'error');
        return;
    }

    // Check if vehicle type matches fuel type
    if (pendingFuelType === "CNG" && !["Car", "Truck", "Bus"].includes(vehicleInfo.type)) {
        showNotification(`${vehicleInfo.type}s cannot use CNG`, 'error');
        return;
    }
    
    if (pendingFuelType === "EV" && vehicleInfo.type !== "EV") {
        showNotification("Only EV vehicles can use charging station", 'error');
        return;
    }

    // Process fuel booking
    fuelRevenue += pendingFuelPrice;
    fuelRevenueHistory.push(pendingFuelPrice);
    revenue += pendingFuelPrice;
    revenueHistory.push(pendingFuelPrice);

    if (pendingFuelType === "CNG") cngCount++;
    if (pendingFuelType === "EV") evCount++;

    // Add to fuel bookings history
    fuelBookings.push({
        type: pendingFuelType,
        price: pendingFuelPrice,
        vehicleNumber: vehicleNumber,
        vehicleType: vehicleInfo.type,
        floor: vehicleFloor,
        timestamp: new Date().toLocaleString()
    });

    updateFuelCharts();
    updateStats();
    updateCharts();
    renderFuelHistory();
    closeFuelModal();

    showNotification(`${pendingFuelType} refueled for ${vehicleNumber} (Floor ${vehicleFloor}) - ₹${pendingFuelPrice}`, 'success');
}

function renderFuelHistory() {
    let history = document.getElementById("fuelHistory");
    if (!history) return;
    
    if (fuelBookings.length === 0) {
        history.innerHTML = `
            <h3><i class="fas fa-history"></i> Fuel History</h3>
            <p style="text-align: center; color: var(--text-light); padding: 20px;">No fuel sessions yet</p>
        `;
        return;
    }

    let html = '<h3><i class="fas fa-history"></i> Recent Fuel Sessions</h3>';
    
    fuelBookings.slice().reverse().slice(0, 5).forEach((b, index) => {
        html += `
            <div class="cart-box" style="margin-top: 15px;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <p><strong>${b.type} Session</strong></p>
                    <small>${b.timestamp}</small>
                </div>
                <p style="margin: 10px 0;">
                    <strong>Vehicle:</strong> ${b.vehicleNumber} (${b.vehicleType}) | Floor ${b.floor}<br>
                    <strong>Amount:</strong> ₹${b.price}
                </p>
            </div>`;
    });
    
    history.innerHTML = html;
}

function updateFuelCharts() {
    if (document.getElementById("fuelChart")) {
        if (fuelChart) fuelChart.destroy();
        fuelChart = new Chart(document.getElementById("fuelChart"), {
            type: "doughnut",
            data: {
                labels: ["CNG", "EV"],
                datasets: [{
                    data: [cngCount, evCount],
                    backgroundColor: ["#f59e0b", "#22c55e"],
                    borderWidth: 0,
                    hoverOffset: 10
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'bottom' } },
                cutout: '70%'
            }
        });
    }

    if (document.getElementById("fuelRevenueChart")) {
        if (fuelRevenueChart) fuelRevenueChart.destroy();
        fuelRevenueChart = new Chart(document.getElementById("fuelRevenueChart"), {
            type: "line",
            data: {
                labels: fuelRevenueHistory.map((_, i) => "S" + (i + 1)),
                datasets: [{
                    label: "Fuel Revenue",
                    data: fuelRevenueHistory,
                    borderColor: "#2563eb",
                    backgroundColor: "rgba(37,99,235,0.1)",
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: "#2563eb",
                    pointBorderColor: "#fff",
                    pointBorderWidth: 2,
                    pointRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } }
            }
        });
    }
}

// ================= ADMIN FUNCTIONS =================
function adminLogin() {
    const password = document.getElementById("adminPassword").value;
    
    if (password === ADMIN_PASSWORD) {
        isAdminAuthenticated = true;
        document.getElementById("adminLoginForm").classList.add("hidden");
        document.getElementById("adminDashboard").classList.remove("hidden");
        refreshAdminData();
        showNotification("Admin login successful!", "success");
    } else {
        showNotification("Invalid password! Please try again.", "error");
    }
}

function adminLogout() {
    isAdminAuthenticated = false;
    document.getElementById("adminLoginForm").classList.remove("hidden");
    document.getElementById("adminDashboard").classList.add("hidden");
    document.getElementById("adminPassword").value = "";
    showNotification("Logged out successfully", "success");
}

function refreshAdminData() {
    // Update summary cards
    const parkedCount = parkingSlots.filter(slot => slot !== null).length;
    const totalRevenue = revenue;
    
    // Calculate wash revenue
    const washRevenue = washBookings.reduce((sum, booking) => sum + booking.total, 0);
    
    // Calculate parking revenue (total - wash - fuel)
    const parkingRevenue = revenue - washRevenue - fuelRevenue;
    
    document.getElementById("adminTotalRevenue").innerText = "₹" + totalRevenue;
    document.getElementById("adminParkedCount").innerText = parkedCount;
    document.getElementById("adminWashCount").innerText = washBookings.length;
    document.getElementById("adminFuelCount").innerText = fuelBookings.length;
    
    // Update revenue breakdown
    document.getElementById("adminParkingRevenue").innerText = "₹" + (parkingRevenue > 0 ? parkingRevenue : 0);
    document.getElementById("adminWashRevenue").innerText = "₹" + washRevenue;
    document.getElementById("adminFuelRevenue").innerText = "₹" + fuelRevenue;
    document.getElementById("adminTotalRevenueDetail").innerText = "₹" + totalRevenue;
    
    // Update vehicle table
    refreshVehicleTable();
    
    // Update wash table
    refreshWashTable();
    
    // Update fuel table
    refreshFuelTable();
}

function refreshVehicleTable() {
    const tbody = document.getElementById("adminVehicleTable");
    if (!tbody) return;
    
    tbody.innerHTML = "";
    
    let hasVehicles = false;
    
    floors.forEach((floor, floorIndex) => {
        floor.slots.forEach((slot, slotIndex) => {
            if (slot) {
                hasVehicles = true;
                const row = document.createElement("tr");
                row.innerHTML = `
                    <td><strong>${floorIndex + 1}-${slotIndex + 1}</strong></td>
                    <td>${slot.vehicle}</td>
                    <td>${slot.type}</td>
                    <td><span class="status-badge active">Parked</span></td>
                `;
                tbody.appendChild(row);
            }
        });
    });
    
    // If no vehicles
    if (!hasVehicles) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align: center; padding: 30px;">No vehicles parked</td></tr>';
    }
}

function refreshWashTable() {
    const tbody = document.getElementById("adminWashTable");
    if (!tbody) return;
    
    tbody.innerHTML = "";
    
    if (washBookings.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 30px;">No wash bookings yet</td></tr>';
        return;
    }
    
    washBookings.slice().reverse().forEach(booking => {
        const row = document.createElement("tr");
        const servicesList = booking.services.map(s => `${s.type}`).join(', ');
        const vehiclesList = booking.services.map(s => s.vehicleNumber).join(', ');
        const floor = booking.services[0]?.floor || 'N/A';
        
        row.innerHTML = `
            <td>${booking.timestamp}</td>
            <td>${servicesList}</td>
            <td>${vehiclesList}</td>
            <td>Floor ${floor}</td>
            <td><strong>₹${booking.total}</strong></td>
        `;
        tbody.appendChild(row);
    });
}

function refreshFuelTable() {
    const tbody = document.getElementById("adminFuelTable");
    if (!tbody) return;
    
    tbody.innerHTML = "";
    
    if (fuelBookings.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 30px;">No fuel sessions yet</td></tr>';
        return;
    }
    
    fuelBookings.slice().reverse().forEach(session => {
        const row = document.createElement("tr");
        row.innerHTML = `
            <td>${session.timestamp}</td>
            <td><span class="status-badge ${session.type === 'CNG' ? 'active' : 'completed'}">${session.type}</span></td>
            <td>${session.vehicleNumber} (${session.vehicleType})</td>
            <td>Floor ${session.floor}</td>
            <td><strong>₹${session.price}</strong></td>
        `;
        tbody.appendChild(row);
    });
}

function exportAdminData() {
    // Calculate wash revenue
    const washRevenue = washBookings.reduce((sum, booking) => sum + booking.total, 0);
    
    const exportData = {
        exportDate: new Date().toLocaleString(),
        systemOverview: {
            totalRevenue: revenue,
            parkedVehicles: parkingSlots.filter(slot => slot !== null).length,
            washBookings: washBookings.length,
            fuelSessions: fuelBookings.length,
            cngSessions: cngCount,
            evSessions: evCount,
            revenueBreakdown: {
                parking: revenue - washRevenue - fuelRevenue,
                wash: washRevenue,
                fuel: fuelRevenue
            }
        },
        parkedVehicles: [],
        washBookings: washBookings,
        fuelSessions: fuelBookings,
        revenueHistory: revenueHistory,
        fuelRevenueHistory: fuelRevenueHistory,
        floorStatistics: floors.map(floor => ({
            floor: floor.id,
            type: floor.type,
            revenue: floor.revenue,
            occupied: floor.occupied,
            total: floor.total,
            vehicleDistribution: floor.vehicleStats
        }))
    };
    
    // Add parked vehicles
    floors.forEach((floor, floorIndex) => {
        floor.slots.forEach((slot, slotIndex) => {
            if (slot) {
                exportData.parkedVehicles.push({
                    floor: floorIndex + 1,
                    slot: slotIndex + 1,
                    vehicleNumber: slot.vehicle,
                    vehicleType: slot.type
                });
            }
        });
    });
    
    // Create and download JSON file
    const dataStr = JSON.stringify(exportData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `smartpark_export_${new Date().toISOString().slice(0,10)}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
    
    showNotification("Data exported successfully!", "success");
}

// ================= SUPPORT CHAT FUNCTIONS =================
function openChat() {
    document.getElementById("chatModal").classList.remove("hidden");

    if (document.getElementById("chatMessages").children.length === 0) {
        setTimeout(() => {
            addBotMessage("👋 Hello! I'm SmartPark AI Assistant. How can I help you today?");
            addBotMessage("You can ask about:\n• Parking prices & floor allocation\n• Wash services\n• Fuel & EV charging with vehicle verification\n• Contact information");
        }, 500);
    }
}

document.addEventListener('click', function(event) {
    const chatModal = document.getElementById('chatModal');
    const chatBtn = document.querySelector('.chat-launch-btn');
    
    if (chatModal && !chatModal.contains(event.target) && !chatBtn?.contains(event.target)) {
        chatModal.classList.add('hidden');
    }
});

const closeBtn = document.getElementById("closeChatBtn");
if (closeBtn) {
    closeBtn.addEventListener("click", function() {
        document.getElementById("chatModal").classList.add("hidden");
    });
}

function sendMessage() {
    let input = document.getElementById("chatInput");
    let message = input.value.trim();
    if (message === "") return;

    addUserMessage(message);
    input.value = "";
    setTimeout(() => smartReply(message), 500);
}

function addUserMessage(text) {
    let chat = document.getElementById("chatMessages");
    let msg = document.createElement("div");
    msg.classList.add("message", "user-message");
    msg.innerText = text;
    chat.appendChild(msg);
    chat.scrollTop = chat.scrollHeight;
}

function addBotMessage(text) {
    let chat = document.getElementById("chatMessages");
    let msg = document.createElement("div");
    msg.classList.add("message", "bot-message");
    msg.innerText = text;
    chat.appendChild(msg);
    chat.scrollTop = chat.scrollHeight;
}

function smartReply(text) {
    text = text.toLowerCase();

    if (text.includes("parking") || text.includes("price") || text.includes("cost")) {
        addBotMessage("🚗 **Parking Prices:**\n• Car: ₹25\n• Bike: ₹15\n• EV: ₹20\n• Truck: ₹40\n• Bus: ₹50\n\n📍 **Floor Allocation:**\nFloors 1-3: Parking\nFloor 4: Car Wash\nFloor 5: Fuel Station");
    } 
    else if (text.includes("wash") || text.includes("clean")) {
        addBotMessage("🧼 **Wash Services:**\n• Basic Wash: ₹150\n• Premium Wash: ₹300\n• Luxury Detailing: ₹500\n\n⚠️ Vehicle must be parked first!");
    }
    else if (text.includes("fuel") || text.includes("cng") || text.includes("ev") || text.includes("charging")) {
        addBotMessage("⛽ **Fuel Station:**\n• CNG Refill: ₹80 (Cars/Trucks/Buses only)\n• EV Charging: ₹120 (EV vehicles only)\n\n⚠️ Vehicle must be parked first and type must match!");
    }
    else if (text.includes("contact") || text.includes("phone") || text.includes("email")) {
        addBotMessage("📞 **Contact Information:**\n• Admin: Armaan Sharma\n• Phone: 8091159269\n• Email: armaan23sh@gmail.com");
    }
    else if (text.includes("admin")) {
        addBotMessage("🔐 **Admin Access:**\nPlease contact the system administrator for access.");
    }
    else if (text.includes("hello") || text.includes("hi") || text.includes("hey")) {
        addBotMessage("Hello! 👋 How can I assist you with SmartPark today?");
    }
    else if (text.includes("thank")) {
        addBotMessage("You're welcome! 😊 Feel free to ask if you need anything else.");
    }
    else {
        addBotMessage("I'm here to help! You can ask me about parking, wash services, fuel stations, or contact information.");
    }
}

// ================= CLOSE MODAL ON OUTSIDE CLICK =================
window.onclick = function(event) {
    const washModal = document.getElementById('washDetailsModal');
    const fuelModal = document.getElementById('fuelDetailsModal');
    if (event.target === washModal) {
        closeWashModal();
    }
    if (event.target === fuelModal) {
        closeFuelModal();
    }
}

// ================= INITIALIZE =================
// Call initialization functions
initParking();
updateCharts();
updateFuelCharts();
renderWashHistory();
renderFuelHistory();
updateStats();
updateFloorDisplay();