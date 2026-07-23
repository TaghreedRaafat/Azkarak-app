/* ==========================================================================
   Prayer Tracker - Monthly Tracker Script (js/monthly.js)
   ========================================================================== */

let currentMonthOffset = 0;

document.addEventListener("DOMContentLoaded", () => {
    renderMonthData();

    document.getElementById("prevMonthBtn")?.addEventListener("click", () => {
        currentMonthOffset--;
        renderMonthData();
    });

    document.getElementById("nextMonthBtn")?.addEventListener("click", () => {
        currentMonthOffset++;
        renderMonthData();
    });
});

function formatDateToYYYYMMDD(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// دالة حساب نسبة الإنجاز الموحدة لمنع أي أخطاء في الفروق
function calculateDayScoreFromData(saved) {
    if (!saved) return 0;

    let totalGlobalPoints = 0;
    let earnedGlobalPoints = 0;

    // 1. الصلوات والعدادات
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
                    earnedGlobalPoints += Math.min((val || 0) / 100, 1);
                });
            }
        });
    }

    // 2. النوافل
    if (saved.nawafil) {
        Object.keys(saved.nawafil).forEach(key => {
            totalGlobalPoints++;
            if (saved.nawafil[key]) earnedGlobalPoints++;
        });
    }

    // 3. الأذكار والقرآن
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

function getDaysInMonth(offset = 0) {
    const days = [];
    const now = new Date();
    
    // ضبط تاريخ الشهر بناءً على الـ Offset
    const targetDate = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    const year = targetDate.getFullYear();
    const month = targetDate.getMonth();

    const totalDays = new Date(year, month + 1, 0).getDate();

    for (let day = 1; day <= totalDays; day++) {
        days.push(new Date(year, month, day, 12, 0, 0));
    }
    return days;
}

function renderMonthData() {
    const daysGrid = document.getElementById("monthDaysGrid");
    const monthTitleText = document.getElementById("monthTitleText");
    const monthAverageScore = document.getElementById("monthAverageScore");

    if (!daysGrid) return;

    const days = getDaysInMonth(currentMonthOffset);
    const todayStr = formatDateToYYYYMMDD(new Date());

    const monthName = days[0].toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' });
    if (monthTitleText) {
        monthTitleText.textContent = monthName;
    }

    daysGrid.innerHTML = "";
    let totalMonthScore = 0;

    days.forEach(dateObj => {
        const dateKey = formatDateToYYYYMMDD(dateObj);
        const dayScore = calculateDayScore(dateKey);
        totalMonthScore += dayScore;

        const isToday = (dateKey === todayStr);
        const dayNumber = dateObj.getDate();
        const dayName = dateObj.toLocaleDateString('ar-EG', { weekday: 'short' });

        const card = document.createElement("div");
        card.className = `month-day-card ${isToday ? 'is-today' : ''}`;

        let statusClass = 'low';
        if (dayScore >= 80) statusClass = 'high';
        else if (dayScore >= 45) statusClass = 'med';

        card.innerHTML = `
            <div class="month-card-header">
                <span class="day-num">${dayNumber}</span>
                <span class="day-name">${dayName}</span>
            </div>
            <div class="score-circle ${statusClass}">${dayScore}%</div>
            <button class="edit-btn-mini" onclick="openDayForEdit('${dateKey}')">
                <i class="fa-solid fa-pen"></i> تعديل
            </button>
        `;

        daysGrid.appendChild(card);
    });

    const avgScore = days.length > 0 ? Math.round(totalMonthScore / days.length) : 0;
    if (monthAverageScore) {
        monthAverageScore.textContent = `${avgScore}%`;
    }
}

function openDayForEdit(dateKey) {
    localStorage.setItem("prayerTracker_selectedEditDate", dateKey);
    window.location.href = "daily.html";
}