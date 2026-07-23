/* ==========================================================================
   Prayer Tracker - Weekly Tracker Script (js/weekly.js)
   ========================================================================== */

let currentWeekOffset = 0;

document.addEventListener("DOMContentLoaded", () => {
    renderWeekData();

    document.getElementById("prevWeekBtn")?.addEventListener("click", () => {
        currentWeekOffset--;
        renderWeekData();
    });

    document.getElementById("nextWeekBtn")?.addEventListener("click", () => {
        currentWeekOffset++;
        renderWeekData();
    });
});

function formatDateToYYYYMMDD(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function getWeekDays(offset = 0) {
    const days = [];
    const now = new Date();
    
    // ضبط الوقت لتفادي مشاكل فروق الساعات
    now.setHours(12, 0, 0, 0);
    now.setDate(now.getDate() + (offset * 7));
    
    const dayOfWeek = now.getDay(); // 0 الأحد، 6 السبت
    const distanceToSaturday = (dayOfWeek + 1) % 7;
    
    const saturday = new Date(now);
    saturday.setDate(now.getDate() - distanceToSaturday);

    for (let i = 0; i < 7; i++) {
        const d = new Date(saturday);
        d.setDate(saturday.getDate() + i);
        days.push(d);
    }
    return days;
}
function calculateDayScoreFromData(saved) {
    if (!saved) return 0;

    let totalGlobalPoints = 0;
    let earnedGlobalPoints = 0;

    // 1. حساب الصلوات والعدادات
    if (saved.prayers) {
        Object.keys(saved.prayers).forEach(pName => {
            const pData = saved.prayers[pName];
            if (pData.tasks) {
                Object.keys(pData.tasks).forEach(taskKey => {
                    totalGlobalPoints++;
                    if (pData.tasks[taskKey]) earnedGlobalPoints++;
                });
            }
            if (pData.counters && Array.isArray(pData.counters)) {
                pData.counters.forEach(val => {
                    totalGlobalPoints++;
                    // افترضنا هنا العداد الأساسي من 100
                    earnedGlobalPoints += Math.min((val || 0) / 100, 1);
                });
            }
        });
    }

    // 2. حساب النوافل
    if (saved.nawafil) {
        Object.keys(saved.nawafil).forEach(key => {
            totalGlobalPoints++;
            if (saved.nawafil[key]) earnedGlobalPoints++;
        });
    }

    // 3. حساب الأذكار والورد
    if (saved.wird) {
        if (saved.wird.morning !== undefined) { totalGlobalPoints++; if (saved.wird.morning) earnedGlobalPoints++; }
        if (saved.wird.evening !== undefined) { totalGlobalPoints++; if (saved.wird.evening) earnedGlobalPoints++; }
        if (saved.wird.ayatKursi !== undefined) { totalGlobalPoints++; if (saved.wird.ayatKursi) earnedGlobalPoints++; }
        if (saved.wird.surahMulk !== undefined) { totalGlobalPoints++; if (saved.wird.surahMulk) earnedGlobalPoints++; }

        const targetPages = Math.max(parseInt(saved.wird.targetPages) || 1, 1);
        const readPagesCount = parseInt(saved.wird.readPagesCount) || 0;
        
        totalGlobalPoints++;
        earnedGlobalPoints += Math.min(readPagesCount / targetPages, 1);
    }

    if (totalGlobalPoints === 0) return 0;

    // استخدام دقة أرقام عشرية ثابتة قبل التقريب لمنع التذبذب بين 1%
    const finalScore = (earnedGlobalPoints / totalGlobalPoints) * 100;
    return Math.round(Number(finalScore.toFixed(4)));
}
function calculateDayScore(dateStr) {
    const rawData = localStorage.getItem(`prayerTracker_data_${dateStr}`);
    if (!rawData) return 0;

    try {
        const saved = JSON.parse(rawData);
        return calculateDayScoreFromData(saved);
    } catch (e) {
        return 0;
    }
}

function renderWeekData() {
    const daysGrid = document.getElementById("daysGrid");
    const weekRangeText = document.getElementById("weekRangeText");
    const weekAverageScore = document.getElementById("weekAverageScore");

    if (!daysGrid) return;

    const days = getWeekDays(currentWeekOffset);
    const todayStr = formatDateToYYYYMMDD(new Date());

    const startDateStr = days[0].toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' });
    const endDateStr = days[6].toLocaleDateString('ar-EG', { day: 'numeric', month: 'short', year: 'numeric' });
    
    if (weekRangeText) {
        weekRangeText.textContent = `${startDateStr} - ${endDateStr}`;
    }

    daysGrid.innerHTML = "";
    let totalWeekScore = 0;

    days.forEach(dateObj => {
        const dateKey = formatDateToYYYYMMDD(dateObj);
        const dayScore = calculateDayScore(dateKey);
        totalWeekScore += dayScore;

        const isToday = (dateKey === todayStr);
        const dayName = dateObj.toLocaleDateString('ar-EG', { weekday: 'long' });
        const dayDate = dateObj.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' });

        const card = document.createElement("div");
        card.className = `day-card ${isToday ? 'is-today' : ''}`;

        card.innerHTML = `
            <div>
                <div class="day-header">
                    <div class="day-title">
                        <h3>${dayName} ${isToday ? '🌸' : ''}</h3>
                        <span>${dayDate}</span>
                    </div>
                    <div class="day-badge">${dayScore}%</div>
                </div>
                <div class="day-progress-bar">
                    <div class="day-progress-fill" style="width: ${dayScore}%"></div>
                </div>
            </div>
            <button class="edit-day-btn" onclick="openDayForEdit('${dateKey}')">
                <i class="fa-solid fa-pen-to-square"></i> ${isToday ? 'متابعة اليوم' : 'تعديل هذا اليوم'}
            </button>
        `;

        daysGrid.appendChild(card);
    });

    const avgScore = Math.round(totalWeekScore / 7);
    if (weekAverageScore) {
        weekAverageScore.textContent = `${avgScore}%`;
    }
}

function openDayForEdit(dateKey) {
    localStorage.setItem("prayerTracker_selectedEditDate", dateKey);
    window.location.href = "daily.html";
}